import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { ArrowLeft, FolderOpen, Play, Trash2 } from "lucide-react";
import { api } from "./api";
import { AdvancedPanel } from "./components/AdvancedPanel";
import {
  ArabicPatchesView,
  type ArabicDefenderNotice,
  type ArabicInstallNoteNotice,
} from "./components/ArabicPatchesView";
import {
  CatalogUpdatesModal,
  type CatalogNoticeRow,
} from "./components/CatalogUpdatesModal";
import { DlssSwapperTab } from "./components/DlssSwapperTab";
import { DownloadProgressBar } from "./components/DownloadProgressBar";
import { GameLibraryView } from "./components/GameLibraryView";
import { LogDrawer } from "./components/LogDrawer";
import { ModsSectionView } from "./components/ModsSectionView";
import { NoticeBanner } from "./components/NoticeBanner";
import { OptiScalerTab } from "./components/OptiScalerTab";
import { Rtx40MfgTab } from "./components/Rtx40MfgTab";
import { SaveFilesView } from "./components/SaveFilesView";
import {
  SettingsView,
  type SettingsTabKey,
} from "./components/SettingsView";
import { Sidebar } from "./components/Sidebar";
import { SupportModal } from "./components/SupportModal";
import { ToggleSwitch } from "./components/ToggleSwitch";
import { WhatsNewModal } from "./components/WhatsNewModal";
import { dict, type Lang } from "./i18n";
import {
  isHybridWarning,
  isOnlineBlocked,
  type AppSection,
  type AppUpdateInfo,
  type ArabicCatalog,
  type ArabicPatchEntry,
  type ArabicPatchManifest,
  type BootstrapState,
  type CommunityAnnouncement,
  type DlssManifestSummary,
  type DlssMfgDriverOverride,
  type DlssMfgDriverStatus,
  type DlssPresetOverride,
  type DlssPresetStatus,
  type DownloadProgressEvent,
  type GameAnalysis,
  type GameArtwork,
  type GameEntry,
  type GameModStatus,
  type GameSwappableDll,
  type GpuFamily,
  type IniConfig,
  type LogDiagnostics,
  type ManifestDllRecord,
  type MfgUnlockerGameStatus,
  type ModArchiveInspection,
  type ModCatalogGame,
  type OptiScalerConfig,
  type OptiScalerGameStatus,
  type PackageCapabilities,
  type PresetKind,
  type SaveFileCatalog,
  type SaveFileEntry,
  type SaveFileManifest,
  type StorageInfo,
  type SwappableDllKind,
  type UiAccent,
  type UiPreferences,
} from "./types";

const DEFAULT_CONFIG: IniConfig = {
  enabled: true,
  engine: "DLSS",
  maxGeneratedFrames: 1,
  dlssgOptimized: 1,
  dlssgMode: "Quality",
  dlssgPreset: "C",
  xefgMode: "Quality",
  xefgFlowResolution: "Middle",
  xefgUseHudless: "Auto",
  srMode: "Off",
  rrMode: "Off",
  runtimeMode: "Bundled",
  loggingLevel: 1,
  loggingDirectory: "dlssg_sm86\\logs",
  debugHud: false,
  toggleOfficialKey: null,
  markerScale: 3,
  frameTiming: false,
  spoofArchToGame: "Auto",
  spoofArchValue: "Auto",
  extraKeys: {},
};

const EMPTY_CAPS: PackageCapabilities = {
  hasXefg: true,
  hasSr: false,
  hasRr: false,
};

const DISCORD_URL = "https://discord.gg/nyAgMRwxbq";

const SEEN_ARABIC_IDS_KEY = "ezzframe_seen_arabic_ids_v1";
const SEEN_SAVE_IDS_KEY = "ezzframe_seen_save_ids_v1";
const SEEN_MOD_IDS_KEY = "ezzframe_seen_mod_ids_v1";
const SEEN_ANNOUNCEMENT_ID_KEY = "ezzframe_seen_announcement_id_v1";
const UI_PREFS_KEY = "ezzframe_ui_prefs_v1";

const DEFAULT_UI_PREFS: UiPreferences = {
  theme: "charcoal",
  accent: "auto",
  defaultSection: "library",
  showCatalogUpdates: true,
  hideBlockedGames: false,
};

function readUiPrefs(): UiPreferences {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return DEFAULT_UI_PREFS;
    const parsed = JSON.parse(raw) as Partial<UiPreferences>;
    return {
      theme: parsed.theme === "oled" ? "oled" : "charcoal",
      accent:
        parsed.accent === "green" ||
        parsed.accent === "red" ||
        parsed.accent === "blue" ||
        parsed.accent === "neutral"
          ? parsed.accent
          : "auto",
      defaultSection:
        parsed.defaultSection === "arabic" ||
        parsed.defaultSection === "saves" ||
        parsed.defaultSection === "mods"
          ? parsed.defaultSection
          : "library",
      showCatalogUpdates: parsed.showCatalogUpdates !== false,
      hideBlockedGames: Boolean(parsed.hideBlockedGames),
    };
  } catch {
    return DEFAULT_UI_PREFS;
  }
}

function resolveAccentTokens(accent: UiAccent, gpuFamily?: GpuFamily) {
  const effective: Exclude<UiAccent, "auto"> =
    accent !== "auto"
      ? accent
      : gpuFamily?.startsWith("amd")
        ? "red"
        : gpuFamily === "intelArc"
          ? "blue"
          : "green";

  switch (effective) {
    case "red":
      return {
        accent: "#d9534f",
        toggleBg: "#4a1f1f",
        toggleBorder: "rgba(217, 83, 79, 0.55)",
        toggleKnob: "#f0b4b2",
      };
    case "blue":
      return {
        accent: "#3b82f6",
        toggleBg: "#1d3354",
        toggleBorder: "rgba(59, 130, 246, 0.55)",
        toggleKnob: "#b8d4fc",
      };
    case "neutral":
      return {
        accent: "#d4d4d8",
        toggleBg: "#34343a",
        toggleBorder: "rgba(212, 212, 216, 0.45)",
        toggleKnob: "#ededee",
      };
    default:
      return {
        accent: "#6ea81d",
        toggleBg: "#3b5816",
        toggleBorder: "rgba(110, 168, 29, 0.55)",
        toggleKnob: "#d4e8b4",
      };
  }
}

const STARTUP_PROBE_CONCURRENCY = 4;

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  isCancelled: () => boolean,
  worker: (item: T) => Promise<void>
): Promise<void> {
  if (items.length === 0) return;
  let index = 0;
  const runners = Array.from(
    { length: Math.min(limit, items.length) },
    async () => {
      while (!isCancelled() && index < items.length) {
        const item = items[index++];
        await worker(item);
      }
    }
  );
  await Promise.all(runners);
}

const MOD_ARCHIVE_EXTENSIONS = new Set([
  "zip",
  "7z",
  "rar",
  "pak",
  "ucas",
  "utoc",
  "asi",
  "lua",
  "dll",
  "fbmod",
  "scs",
  "package",
  "ts4script",
  "jar",
  "oiv",
]);

const LOCAL_ARABIC_EXTENSIONS = new Set(["zip", "7z", "pak", "ucas", "utoc"]);

function getLowerExtension(filePath: string): string {
  const leaf = filePath.split(/[\\/]/).pop() ?? "";
  const dot = leaf.lastIndexOf(".");
  return dot > 0 ? leaf.slice(dot + 1).toLowerCase() : "";
}

function readSeenIdSet(storageKey: string): Set<string> | null {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (raw === null) return null;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return null;
    return new Set(arr.filter((v): v is string => typeof v === "string"));
  } catch {
    return null;
  }
}

function writeSeenIdSet(storageKey: string, ids: Iterable<string>) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota errors
  }
}

const DEFAULT_OPTI_CONFIG: OptiScalerConfig = {
  upscaler: "fsr4",
  fsr4Int8Mode: "auto",
  frameGen: "fsrfg",
  spoofDxgi: true,
  watermark: false,
  proxyName: "dxgi.dll",
};

export default function App() {
  const [boot, setBoot] = useState<BootstrapState | null>(null);
  const [bootError, setBootError] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("ar");
  const [games, setGames] = useState<GameEntry[]>([]);
  const [artworks, setArtworks] = useState<Record<string, GameArtwork>>({});
  const [analyses, setAnalyses] = useState<Record<string, GameAnalysis>>({});

  // Top-level section: "library" | "arabic" | "saves" | "mods" | "settings"
  const [uiPrefs, setUiPrefs] = useState<UiPreferences>(() => readUiPrefs());
  const [activeSection, setActiveSection] = useState<AppSection>(
    () => readUiPrefs().defaultSection
  );
  const [settingsInitialTab, setSettingsInitialTab] =
    useState<SettingsTabKey>("general");
  const [storageInfo, setStorageInfo] = useState<StorageInfo | null>(null);
  const [clearingCache, setClearingCache] = useState(false);
  const [syncingAll, setSyncingAll] = useState(false);
  const [activeModsGameId, setActiveModsGameId] = useState<string | null>(null);
  const [pendingModInspection, setPendingModInspection] = useState<{
    gameId: string;
    inspection: ModArchiveInspection;
  } | null>(null);
  const pendingModInspectionRef = useRef<{
    gameId: string;
    inspection: ModArchiveInspection;
  } | null>(null);
  const [modsResetTick, setModsResetTick] = useState(0);
  const [modCatalog, setModCatalog] = useState<ModCatalogGame[]>([]);
  const [arabicCatalog, setArabicCatalog] = useState<ArabicCatalog | null>(
    null
  );
  const [loadingArabic, setLoadingArabic] = useState(false);
  const [installedArabic, setInstalledArabic] = useState<ArabicPatchManifest[]>(
    []
  );
  const [busyArabicKey, setBusyArabicKey] = useState<string | null>(null);
  const [arabicDefenderNotice, setArabicDefenderNotice] =
    useState<ArabicDefenderNotice | null>(null);
  const [arabicInstallNote, setArabicInstallNote] =
    useState<ArabicInstallNoteNotice | null>(null);

  // Save Files catalog & installed saves state
  const [saveCatalog, setSaveCatalog] = useState<SaveFileCatalog | null>(null);
  const [loadingSaves, setLoadingSaves] = useState(false);
  const [installedSaves, setInstalledSaves] = useState<SaveFileManifest[]>([]);
  const [busySaveKey, setBusySaveKey] = useState<string | null>(null);
  const [savesResetTick, setSavesResetTick] = useState(0);

  // Automatic per-section new catalog items + remote GitHub community announcement
  const [sectionNotice, setSectionNotice] = useState<{
    section: "arabic" | "saves" | "mods";
    storageKey: string;
    allIds: string[];
    rows: CatalogNoticeRow[];
  } | null>(null);
  const [communityAnnouncement, setCommunityAnnouncement] =
    useState<CommunityAnnouncement | null>(null);

  // View router: null = Full Library Grid; string = Game Detail View
  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<
    "frameGen" | "optiscaler" | "swapper"
  >("frameGen");
  const [gameModStatuses, setGameModStatuses] = useState<
    Record<string, GameModStatus>
  >({});
  const [busyModOp, setBusyModOp] = useState<string | null>(null);
  const [optiStatuses, setOptiStatuses] = useState<
    Record<string, OptiScalerGameStatus>
  >({});
  const [optiConfig, setOptiConfig] =
    useState<OptiScalerConfig>(DEFAULT_OPTI_CONFIG);
  const [mfgStatuses, setMfgStatuses] = useState<
    Record<string, MfgUnlockerGameStatus>
  >({});
  const [mfgProxy, setMfgProxy] = useState<string>("version.dll");

  const [selectedProxy, setSelectedProxy] = useState<string>("");
  const [allowBackupForeign, setAllowBackupForeign] = useState(false);
  const [upgradeGenARuntime, setUpgradeGenARuntime] = useState(true);
  const [config, setConfig] = useState<IniConfig>(DEFAULT_CONFIG);
  const [activePreset, setActivePreset] = useState<PresetKind | "custom">(
    "recommended"
  );

  // DLSS Swapper state
  const [manifest, setManifest] = useState<DlssManifestSummary | null>(null);
  const [loadingManifest, setLoadingManifest] = useState(false);
  const [gameDlls, setGameDlls] = useState<Record<string, GameSwappableDll[]>>(
    {}
  );
  const [busyDllOp, setBusyDllOp] = useState<{
    kind: SwappableDllKind;
    path: string;
    op: "swap" | "restore";
  } | null>(null);
  const [dlssPresets, setDlssPresets] = useState<
    Record<string, DlssPresetStatus>
  >({});
  const [savingPreset, setSavingPreset] = useState(false);
  const [dlssMfgOverrides, setDlssMfgOverrides] = useState<
    Record<string, DlssMfgDriverStatus>
  >({});
  const [savingMfgOverride, setSavingMfgOverride] = useState(false);

  // App self-updater & global restore state
  const [appUpdate, setAppUpdate] = useState<AppUpdateInfo | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updatingApp, setUpdatingApp] = useState(false);
  const [restoringAll, setRestoringAll] = useState(false);

  const [scanning, setScanning] = useState(false);
  const [syncingEngine, setSyncingEngine] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [downloadsByTask, setDownloadsByTask] = useState<
    Record<string, DownloadProgressEvent>
  >({});
  const [dragging, setDragging] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [logDiag, setLogDiag] = useState<LogDiagnostics | null>(null);
  const [toast, setToast] = useState<{
    kind: "ok" | "err";
    text: string;
  } | null>(null);

  const activeGameIdRef = useRef<string | null>(null);
  const activeSectionRef = useRef<AppSection>(activeSection);
  const activeModsGameIdRef = useRef<string | null>(null);
  const gameModStatusesRef = useRef<Record<string, GameModStatus>>({});
  const busyActionRef = useRef<string | null>(null);
  const busyModOpRef = useRef<string | null>(null);
  const busyArabicKeyRef = useRef<string | null>(null);
  const busySaveKeyRef = useRef<string | null>(null);
  const artworkRunIdRef = useRef(0);
  const probeRunIdRef = useRef(0);
  const langRef = useRef<Lang>(lang);
  const toastTimerRef = useRef<number | null>(null);
  const engineSyncedRef = useRef(false);
  const whatsNewCheckedRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    activeGameIdRef.current = activeGameId;
  }, [activeGameId]);
  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);
  useEffect(() => {
    activeModsGameIdRef.current = activeModsGameId;
  }, [activeModsGameId]);
  useEffect(() => {
    gameModStatusesRef.current = gameModStatuses;
  }, [gameModStatuses]);
  useEffect(() => {
    busyActionRef.current = busyAction;
  }, [busyAction]);
  useEffect(() => {
    busyModOpRef.current = busyModOp;
  }, [busyModOp]);
  useEffect(() => {
    busyArabicKeyRef.current = busyArabicKey;
  }, [busyArabicKey]);
  useEffect(() => {
    busySaveKeyRef.current = busySaveKey;
  }, [busySaveKey]);
  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  const t = dict[lang];

  const pushToast = useCallback((kind: "ok" | "err", text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ kind, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
      toastTimerRef.current = null;
    }, 4500);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "en" ? "ltr" : "rtl";
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = uiPrefs.theme;
    const tokens = resolveAccentTokens(uiPrefs.accent, boot?.system.gpuFamily);
    document.documentElement.style.setProperty("--accent", tokens.accent);
    document.documentElement.style.setProperty(
      "--toggle-on-bg",
      tokens.toggleBg
    );
    document.documentElement.style.setProperty(
      "--toggle-on-border",
      tokens.toggleBorder
    );
    document.documentElement.style.setProperty(
      "--toggle-on-knob",
      tokens.toggleKnob
    );
    try {
      window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(uiPrefs));
    } catch {
      // Ignore storage quota errors
    }
  }, [uiPrefs, boot?.system.gpuFamily]);

  const handleChangePrefs = useCallback((patch: Partial<UiPreferences>) => {
    setUiPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const loadStorageInfo = useCallback(async () => {
    try {
      const info = await api.getStorageInfo();
      if (mountedRef.current) setStorageInfo(info);
    } catch {
      // Ignore transient storage probe failure
    }
  }, []);

  const handleClearCache = useCallback(async () => {
    setClearingCache(true);
    try {
      const updated = await api.clearAppCache();
      if (mountedRef.current) {
        setStorageInfo(updated);
        pushToast("ok", dict[langRef.current].toastCacheCleared);
      }
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      if (mountedRef.current) setClearingCache(false);
    }
  }, [pushToast]);

  const activePackage = useMemo(() => {
    if (!boot) return null;
    return (
      boot.packages.find((p) => p.id === boot.activePackageId) ??
      boot.packages[0] ??
      null
    );
  }, [boot]);

  const selectedGame = useMemo(
    () => games.find((g) => g.id === activeGameId) ?? null,
    [games, activeGameId]
  );

  const selectedAnalysis = activeGameId ? analyses[activeGameId] ?? null : null;

  const loadArtworksForGames = useCallback(async (list: GameEntry[]) => {
    const runId = ++artworkRunIdRef.current;
    const isCancelled = () =>
      !mountedRef.current || artworkRunIdRef.current !== runId;
    await runWithConcurrency(
      list,
      STARTUP_PROBE_CONCURRENCY,
      isCancelled,
      async (g) => {
        try {
          const art = await api.getGameArtwork(g.id);
          if (!isCancelled() && (art.coverDataUri || art.heroDataUri)) {
            setArtworks((prev) => ({ ...prev, [g.id]: art }));
          }
        } catch {
          // Ignore individual artwork fetch failures
        }
      }
    );
  }, []);

  const refreshAnalysis = useCallback(
    async (gameId: string, syncControls = true) => {
      try {
        const res = await api.analyzeGame(gameId);
        setAnalyses((prev) => ({ ...prev, [gameId]: res }));
        if (syncControls && activeGameIdRef.current === gameId) {
          setSelectedProxy(
            res.installedProxy || res.recommendation.proxyName || "version.dll"
          );
          setAllowBackupForeign(false);
          setUpgradeGenARuntime(res.dlssgGeneration === "genA");
          if (res.currentIni) {
            setConfig(res.currentIni);
            setActivePreset("custom");
          } else {
            setConfig(DEFAULT_CONFIG);
            setActivePreset("recommended");
          }
        }
      } catch (e) {
        pushToast("err", String(e));
      }
    },
    [pushToast]
  );

  const probeStatusesForGames = useCallback((list: GameEntry[]) => {
    const runId = ++probeRunIdRef.current;
    const isCancelled = () =>
      !mountedRef.current || probeRunIdRef.current !== runId;
    const candidates = list.filter((g) => !isOnlineBlocked(g.anticheat));
    void runWithConcurrency(
      candidates,
      STARTUP_PROBE_CONCURRENCY,
      isCancelled,
      async (g) => {
        await Promise.allSettled([
          api.analyzeGame(g.id).then((res) => {
            if (!isCancelled()) {
              setAnalyses((prev) => ({ ...prev, [g.id]: res }));
            }
          }),
          api.getOptiScalerStatus(g.id).then((st) => {
            if (!isCancelled()) {
              setOptiStatuses((prev) => ({ ...prev, [g.id]: st }));
            }
          }),
          api.getMfgUnlockerStatus(g.id).then((st) => {
            if (!isCancelled()) {
              setMfgStatuses((prev) => ({ ...prev, [g.id]: st }));
            }
          }),
          api.getGameModStatus(g.id).then((st) => {
            if (!isCancelled()) {
              setGameModStatuses((prev) => ({ ...prev, [g.id]: st }));
            }
          }),
        ]);
      }
    );
  }, []);

  const loadBootstrap = useCallback(async () => {
    try {
      setBootError(null);
      const data = await api.getBootstrapState();
      setBoot(data);
      setLang(data.language === "en" ? "en" : "ar");
      setGames(data.games);
      void loadArtworksForGames(data.games);
      probeStatusesForGames(data.games);
    } catch (e) {
      setBootError(String(e));
      pushToast("err", String(e));
    }
  }, [loadArtworksForGames, probeStatusesForGames, pushToast]);

  useEffect(() => {
    void loadBootstrap();
    api
      .getModCatalog()
      .then((list) => setModCatalog(list))
      .catch(() => {});
    api
      .getInstalledArabicPatches()
      .then((list) => setInstalledArabic(list))
      .catch(() => {});
  }, [loadBootstrap]);

  // Silent background auto-update for dlssg_for_sm86 (only on RTX 20/30/50 where it's used)
  // Live download progress listener from Rust backend
  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | null = null;
    listen<DownloadProgressEvent>("download-progress", (event) => {
      if (disposed) return;
      const ev = event.payload;
      setDownloadsByTask((prev) => {
        if (ev.stage === "done" || ev.stage === "error") {
          if (!(ev.taskId in prev)) return prev;
          const next = { ...prev };
          delete next[ev.taskId];
          return next;
        }
        return { ...prev, [ev.taskId]: ev };
      });
    })
      .then((fn) => {
        if (disposed) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(() => {});
    return () => {
      disposed = true;
      if (unlisten) unlisten();
    };
  }, []);

  // Show one-time "What's New" modal on first launch of a new app version
  useEffect(() => {
    if (!boot || whatsNewCheckedRef.current) return;
    whatsNewCheckedRef.current = true;
    if (boot.appVersion && boot.lastSeenAppVersion !== boot.appVersion) {
      setShowWhatsNew(true);
    }
  }, [boot]);

  const handleDismissWhatsNew = useCallback(() => {
    setShowWhatsNew(false);
    if (!boot?.appVersion) return;
    const ver = boot.appVersion;
    setBoot((prev) => (prev ? { ...prev, lastSeenAppVersion: ver } : prev));
    api.markWhatsNewSeen(ver).catch(() => {});
  }, [boot?.appVersion]);

  useEffect(() => {
    if (!boot || engineSyncedRef.current) return;
    if (
      boot.system.gpuFamily !== "nvidiaRtx" ||
      boot.system.gpuTier === "rtx40Ada"
    ) {
      engineSyncedRef.current = true;
      return;
    }
    engineSyncedRef.current = true;
    setSyncingEngine(true);
    api
      .autoSyncEnginePackage(false)
      .then((res) => {
        if (!mountedRef.current) return;
        if (res.status === "updated") {
          void loadBootstrap();
          if (res.version) {
            pushToast(
              "ok",
              `${dict[langRef.current].toastEngineAutoUpdated} v${res.version}`
            );
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mountedRef.current) setSyncingEngine(false);
      });
  }, [boot, loadBootstrap, pushToast]);

  // Silent startup sync for remote mod_engines_db.json (updates catalog & tool definitions cleanly without rebuilding app)
  useEffect(() => {
    let cancelled = false;
    api
      .syncModEnginesDb(false)
      .then(() => {
        if (cancelled) return;
        return api.getModCatalog().then((cat) => {
          if (!cancelled) setModCatalog(cat);
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Silent startup check for newer EzzFrame releases on GitHub (with auto-retry on network reconnect)
  useEffect(() => {
    let cancelled = false;
    let foundUpdate = false;

    const runCheck = () => {
      if (cancelled || foundUpdate) return;
      api
        .checkAppUpdate()
        .then((info) => {
          if (!cancelled && info.available) {
            foundUpdate = true;
            setAppUpdate(info);
          }
        })
        .catch(() => {});
    };

    runCheck();
    const retryTimer = window.setTimeout(runCheck, 25_000);
    window.addEventListener("online", runCheck);

    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
      window.removeEventListener("online", runCheck);
    };
  }, []);

  const loadManifest = useCallback(
    async (forceRefresh = false) => {
      setLoadingManifest(true);
      try {
        const data = await api.getDlssManifest(forceRefresh);
        setManifest(data);
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setLoadingManifest(false);
      }
    },
    [pushToast]
  );

  const refreshAllGameStatuses = useCallback(
    async (gameId: string, syncControls = true) => {
      await refreshAnalysis(gameId, syncControls);
      api
        .getOptiScalerStatus(gameId)
        .then((st) => {
          setOptiStatuses((prev) => ({ ...prev, [gameId]: st }));
          if (activeGameIdRef.current === gameId) {
            setOptiConfig(st.config);
          }
        })
        .catch(() => {});
      api
        .getMfgUnlockerStatus(gameId)
        .then((st) => {
          setMfgStatuses((prev) => ({ ...prev, [gameId]: st }));
          if (activeGameIdRef.current === gameId) {
            setMfgProxy(st.activeProxy || st.recommendedProxy || "version.dll");
          }
        })
        .catch(() => {});
      api
        .scanGameDlssDlls(gameId)
        .then((dlls) => setGameDlls((prev) => ({ ...prev, [gameId]: dlls })))
        .catch(() => {});
      api
        .getGameDlssPreset(gameId)
        .then((st) => setDlssPresets((prev) => ({ ...prev, [gameId]: st })))
        .catch(() => {});
      api
        .getGameDlssMfgOverride(gameId)
        .then((st) =>
          setDlssMfgOverrides((prev) => ({ ...prev, [gameId]: st }))
        )
        .catch(() => {});
      api
        .getGameModStatus(gameId)
        .then((st) => setGameModStatuses((prev) => ({ ...prev, [gameId]: st })))
        .catch(() => {});
    },
    [refreshAnalysis]
  );

  const handleOpenGame = useCallback(
    async (gameId: string) => {
      activeGameIdRef.current = gameId;
      setLogDiag(null);
      setActiveGameId(gameId);
      const isRtxGpu = boot?.system?.gpuFamily === "nvidiaRtx";
      setActiveTab(isRtxGpu ? "frameGen" : "optiscaler");

      // Seed cached state immediately so previous game's controls never bleed through
      const cachedOpti = optiStatuses[gameId];
      if (cachedOpti) setOptiConfig(cachedOpti.config);
      const cachedMfg = mfgStatuses[gameId];
      setMfgProxy(
        cachedMfg?.activeProxy || cachedMfg?.recommendedProxy || "version.dll"
      );

      await refreshAnalysis(gameId, true);
      if (activeGameIdRef.current !== gameId) return;
      const targetGame = games.find((g) => g.id === gameId);
      if (isOnlineBlocked(targetGame?.anticheat)) return;
      await refreshAllGameStatuses(gameId, false);
    },
    [
      boot?.system?.gpuFamily,
      games,
      mfgStatuses,
      optiStatuses,
      refreshAllGameStatuses,
      refreshAnalysis,
    ]
  );

  useEffect(() => {
    if (activeTab === "swapper" && !manifest && !loadingManifest) {
      void loadManifest(false);
    }
  }, [activeTab, manifest, loadingManifest, loadManifest]);

  const loadArabicCatalog = useCallback(
    async (forceRefresh = false) => {
      setLoadingArabic(true);
      try {
        const [cat, installed] = await Promise.all([
          api.getArabicCatalog(forceRefresh),
          api.getInstalledArabicPatches(),
        ]);
        setArabicCatalog(cat);
        setInstalledArabic(installed);
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setLoadingArabic(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    if (activeSection === "arabic" && !arabicCatalog && !loadingArabic) {
      void loadArabicCatalog(false);
    }
  }, [activeSection, arabicCatalog, loadingArabic, loadArabicCatalog]);

  const loadSaveCatalog = useCallback(
    async (forceRefresh = false) => {
      setLoadingSaves(true);
      try {
        const [cat, installed] = await Promise.all([
          api.getSaveCatalog(forceRefresh),
          api.getInstalledSaves(),
        ]);
        setSaveCatalog(cat);
        setInstalledSaves(installed);
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setLoadingSaves(false);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    if (activeSection === "saves" && !saveCatalog && !loadingSaves) {
      void loadSaveCatalog(false);
    }
  }, [activeSection, saveCatalog, loadingSaves, loadSaveCatalog]);

  // Fetch optional remote community announcement from GitHub (announcements.json) once on startup
  useEffect(() => {
    let cancelled = false;
    api
      .getCommunityAnnouncement()
      .then((ann) => {
        if (cancelled || !ann || !ann.active || !ann.id) return;
        let seenId: string | null = null;
        try {
          seenId = window.localStorage.getItem(SEEN_ANNOUNCEMENT_ID_KEY);
        } catch {
          seenId = null;
        }
        if (seenId !== ann.id) {
          setCommunityAnnouncement(ann);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-Diff: Detect newly added Arabic patches when the user opens the Arabic section
  useEffect(() => {
    if (
      !uiPrefs.showCatalogUpdates ||
      activeSection !== "arabic" ||
      !arabicCatalog ||
      arabicCatalog.games.length === 0
    ) {
      return;
    }
    const allIds = arabicCatalog.games.map((g) => g.id);
    const seen = readSeenIdSet(SEEN_ARABIC_IDS_KEY);
    if (seen === null) {
      writeSeenIdSet(SEEN_ARABIC_IDS_KEY, allIds);
      return;
    }
    const added = arabicCatalog.games.filter((g) => !seen.has(g.id));
    if (added.length > 0) {
      setSectionNotice({
        section: "arabic",
        storageKey: SEEN_ARABIC_IDS_KEY,
        allIds,
        rows: added.map((g) => ({
          title: g.name,
          detail: g.translator
            ? `${t.sectionNewArabicItemDetail} · ${g.translator}`
            : t.sectionNewArabicItemDetail,
        })),
      });
    }
  }, [
    uiPrefs.showCatalogUpdates,
    activeSection,
    arabicCatalog,
    t.sectionNewArabicItemDetail,
  ]);

  // Auto-Diff: Detect newly added Save Files (grouped by game) when the user opens the Saves section
  useEffect(() => {
    if (
      !uiPrefs.showCatalogUpdates ||
      activeSection !== "saves" ||
      !saveCatalog ||
      saveCatalog.saves.length === 0
    ) {
      return;
    }
    const allIds = saveCatalog.saves.map((s) => s.id);
    const seen = readSeenIdSet(SEEN_SAVE_IDS_KEY);
    if (seen === null) {
      writeSeenIdSet(SEEN_SAVE_IDS_KEY, allIds);
      return;
    }
    const added = saveCatalog.saves.filter((s) => !seen.has(s.id));
    if (added.length > 0) {
      const grouped = new Map<string, { name: string; count: number; firstTitle: string }>();
      for (const s of added) {
        const key = (s.steamAppId?.trim() || s.name.trim().toLowerCase());
        const existing = grouped.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          grouped.set(key, { name: s.name, count: 1, firstTitle: s.title });
        }
      }
      setSectionNotice({
        section: "saves",
        storageKey: SEEN_SAVE_IDS_KEY,
        allIds,
        rows: Array.from(grouped.values()).map((g) => ({
          title: g.name,
          detail:
            g.count === 1
              ? g.firstTitle || t.savesCountSingle
              : `${g.count} ${t.savesCountMany}`,
        })),
      });
    }
  }, [
    uiPrefs.showCatalogUpdates,
    activeSection,
    saveCatalog,
    t.savesCountMany,
    t.savesCountSingle,
  ]);

  // Auto-Diff: Detect newly added Mod profiles when the user opens the Mods section
  useEffect(() => {
    if (
      !uiPrefs.showCatalogUpdates ||
      activeSection !== "mods" ||
      modCatalog.length === 0
    ) {
      return;
    }
    const allIds = modCatalog.map((m) => m.profileId);
    const seen = readSeenIdSet(SEEN_MOD_IDS_KEY);
    if (seen === null) {
      writeSeenIdSet(SEEN_MOD_IDS_KEY, allIds);
      return;
    }
    const added = modCatalog.filter((m) => !seen.has(m.profileId));
    if (added.length > 0) {
      setSectionNotice({
        section: "mods",
        storageKey: SEEN_MOD_IDS_KEY,
        allIds,
        rows: added.map((m) => ({
          title: m.name,
          detail: m.engineLabel || t.sectionNewModItemDetail,
        })),
      });
    }
  }, [
    uiPrefs.showCatalogUpdates,
    activeSection,
    modCatalog,
    t.sectionNewModItemDetail,
  ]);

  const handleImportSpecificZip = useCallback(
    async (zipPath: string) => {
      setBusyAction("import");
      try {
        await api.importPackage(zipPath);
        await loadBootstrap();
        pushToast("ok", t.toastPackageImported);
      } catch (e) {
        const msg = String(e);
        if (msg.includes("missing dlssg_sm86")) {
          pushToast("err", dict[langRef.current].toastDropNotEngineZip);
        } else {
          pushToast("err", msg);
        }
      } finally {
        setBusyAction(null);
      }
    },
    [loadBootstrap, pushToast, t.toastPackageImported]
  );

  const handleAddManualPath = useCallback(
    async (inputPath: string, stayInMods = false) => {
      setBusyAction("addGame");
      try {
        const entry = await api.addManualGame(inputPath);
        setGames((prev) => {
          const exists = prev.some((g) => g.id === entry.id);
          return exists
            ? prev.map((g) => (g.id === entry.id ? entry : g))
            : [entry, ...prev];
        });
        void loadArtworksForGames([entry]);
        if (stayInMods) {
          setActiveSection("mods");
          setActiveModsGameId(entry.id);
          void refreshAnalysis(entry.id, false);
          api
            .getGameModStatus(entry.id)
            .then((st) =>
              setGameModStatuses((prev) => ({ ...prev, [entry.id]: st }))
            )
            .catch(() => {});
        } else {
          setActiveSection("library");
          await handleOpenGame(entry.id);
        }
        if (isOnlineBlocked(entry.anticheat)) {
          pushToast("err", t.toastGameAddedBlocked);
        } else {
          pushToast("ok", t.toastGameAdded);
        }
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setBusyAction(null);
      }
    },
    [
      handleOpenGame,
      loadArtworksForGames,
      pushToast,
      refreshAnalysis,
      t.toastGameAdded,
      t.toastGameAddedBlocked,
    ]
  );

  useEffect(() => {
    pendingModInspectionRef.current = pendingModInspection;
  }, [pendingModInspection]);

  const handleInstallGameModFile = useCallback(
    async (gameId: string, filePath: string, skipInspection = false) => {
      setBusyModOp("installFile");
      try {
        let detectedKind: string | null = null;
        let inspectWarn: string | null = null;

        if (!skipInspection) {
          const inspection = await api.inspectGameModFile(gameId, filePath);
          detectedKind = inspection.detectedKind;
          inspectWarn =
            langRef.current === "ar"
              ? inspection.warningAr ?? null
              : inspection.warningEn ?? null;

          if (
            inspection.detectedKind !== "mod_engine" &&
            (!inspection.canInstallDirectly ||
              inspection.missingPrerequisites.length > 0)
          ) {
            setPendingModInspection({ gameId, inspection });
            return;
          }
        }

        const updated = await api.installGameModFile(gameId, filePath);
        setGameModStatuses((prev) => ({ ...prev, [gameId]: updated }));

        const currentPending = pendingModInspectionRef.current;
        if (detectedKind === "mod_engine") {
          pushToast("ok", dict[langRef.current].toastModEngineInstalled);
          // Re-inspect any waiting mod so its requirements banner turns ready immediately
          if (
            currentPending &&
            currentPending.gameId === gameId &&
            currentPending.inspection.filePath !== filePath
          ) {
            try {
              const refreshed = await api.inspectGameModFile(
                gameId,
                currentPending.inspection.filePath
              );
              setPendingModInspection({ gameId, inspection: refreshed });
            } catch {
              setPendingModInspection(null);
            }
          }
        } else {
          if (
            currentPending &&
            currentPending.gameId === gameId &&
            currentPending.inspection.filePath === filePath
          ) {
            setPendingModInspection(null);
          }
          pushToast(
            "ok",
            inspectWarn ?? dict[langRef.current].toastModInstalled
          );
        }
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setBusyModOp(null);
      }
    },
    [pushToast]
  );

  const handlePickAndInstallGameMod = async (targetGameId?: string) => {
    const gid = targetGameId ?? selectedGame?.id;
    if (!gid) return;
    let filePath: string | null = null;
    try {
      filePath = await api.pickModFile(t.modsPickFileTitle);
    } catch (e) {
      pushToast("err", String(e));
      return;
    }
    if (!filePath) return;
    await handleInstallGameModFile(gid, filePath, false);
  };

  const handleLaunchModTool = useCallback(
    async (toolPath: string) => {
      try {
        await api.launchModTool(toolPath);
        pushToast("ok", dict[langRef.current].toastModToolLaunched);
      } catch (e) {
        pushToast("err", String(e));
      }
    },
    [pushToast]
  );

  const handleInstallModPrerequisite = async (
    prerequisiteId: string,
    targetGameId?: string
  ) => {
    const gid = targetGameId ?? selectedGame?.id;
    if (!gid) return;
    setBusyModOp(`prereq:${prerequisiteId}`);
    try {
      const updated = await api.installModPrerequisite(gid, prerequisiteId);
      setGameModStatuses((prev) => ({ ...prev, [gid]: updated }));
      pushToast("ok", t.toastModPrereqInstalled);

      // Re-inspect any pending mod so missing prerequisites immediately update
      const currentPending = pendingModInspectionRef.current;
      if (currentPending && currentPending.gameId === gid) {
        try {
          const refreshed = await api.inspectGameModFile(
            gid,
            currentPending.inspection.filePath
          );
          setPendingModInspection({ gameId: gid, inspection: refreshed });
        } catch {
          setPendingModInspection(null);
        }
      }
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyModOp(null);
    }
  };

  const handleUninstallGameModEntry = async (
    modId: string,
    targetGameId?: string
  ) => {
    const gid = targetGameId ?? selectedGame?.id;
    if (!gid) return;
    setBusyModOp(`remove:${modId}`);
    try {
      const updated = await api.uninstallGameModEntry(gid, modId);
      setGameModStatuses((prev) => ({ ...prev, [gid]: updated }));
      pushToast("ok", t.toastModRemoved);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyModOp(null);
    }
  };

  const handleSelectModsGame = useCallback(
    (gameId: string | null) => {
      setActiveModsGameId(gameId);
      setPendingModInspection((prev) =>
        prev && prev.gameId === gameId ? prev : null
      );
      if (gameId) {
        api
          .getGameModStatus(gameId)
          .then((st) =>
            setGameModStatuses((prev) => ({ ...prev, [gameId]: st }))
          )
          .catch(() => {});
      }
    },
    []
  );

  const handleSetLang = async (next: Lang) => {
    setLang(next);
    try {
      await api.setLanguage(next);
    } catch {}
  };

  const handleSyncAllEnginesAndCatalogs = async () => {
    setSyncingAll(true);
    try {
      await Promise.allSettled([
        api.autoSyncEnginePackage(true),
        loadArabicCatalog(true),
        loadSaveCatalog(true),
        api.syncModEnginesDb(true),
      ]);
      const fresh = await api.getBootstrapState();
      if (mountedRef.current) {
        setBoot(fresh);
        pushToast("ok", dict[langRef.current].toastSyncComplete);
      }
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      if (mountedRef.current) setSyncingAll(false);
    }
  };

  const handleScanGames = async (silent = false) => {
    setScanning(true);
    try {
      const scanned = await api.scanGames();
      setGames(scanned);
      void loadArtworksForGames(scanned);
      probeStatusesForGames(scanned);
      if (!silent) {
        pushToast("ok", `${t.toastGamesRefreshed} (${scanned.length})`);
      }
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setScanning(false);
    }
  };

  const handlePickFolder = async () => {
    try {
      const path = await api.pickFolder(t.addFolder);
      if (path) await handleAddManualPath(path, false);
    } catch (e) {
      pushToast("err", String(e));
    }
  };

  const handlePickFolderForMods = async () => {
    try {
      const path = await api.pickFolder(t.addFolder);
      if (path) await handleAddManualPath(path, true);
    } catch (e) {
      pushToast("err", String(e));
    }
  };

  const handleAddCustomScanDir = async () => {
    if (!boot) return;
    let dir: string | null = null;
    try {
      dir = await api.pickFolder(t.addScanFolder);
    } catch (e) {
      pushToast("err", String(e));
      return;
    }
    if (!dir) return;
    const next = Array.from(new Set([...boot.customScanDirs, dir]));
    setScanning(true);
    try {
      const updated = await api.setCustomScanDirs(next);
      setBoot({ ...boot, customScanDirs: next });
      setGames(updated);
      void loadArtworksForGames(updated);
      probeStatusesForGames(updated);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setScanning(false);
    }
  };

  const handleRemoveCustomScanDir = async (dir: string) => {
    if (!boot) return;
    const next = boot.customScanDirs.filter((d) => d !== dir);
    setScanning(true);
    try {
      const updated = await api.setCustomScanDirs(next);
      setBoot({ ...boot, customScanDirs: next });
      setGames(updated);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setScanning(false);
    }
  };

  const handleApplyPreset = async (preset: PresetKind) => {
    try {
      const next = await api.getPresetConfig(preset);
      setConfig(next);
      setActivePreset(preset);
    } catch (e) {
      pushToast("err", String(e));
    }
  };

  const handlePrimaryAction = async () => {
    if (!selectedGame || !selectedAnalysis) return;
    if (isOnlineBlocked(selectedAnalysis.anticheat)) return;

    if (!selectedAnalysis.installed) {
      setBusyAction("install");
      try {
        if (!activePackage) {
          setSyncingEngine(true);
          try {
            const res = await api.autoSyncEnginePackage(true);
            if (res.status === "updated" || res.package) {
              await loadBootstrap();
            } else {
              const msg = res.error
                ? `${t.toastEngineOfflineNeeded} (${res.error})`
                : t.toastEngineOfflineNeeded;
              pushToast("err", msg);
              return;
            }
          } finally {
            setSyncingEngine(false);
          }
        }

        const effectiveProxy =
          selectedProxy ||
          selectedAnalysis.recommendation.proxyName ||
          "version.dll";
        const updated = await api.installGameMod({
          gameId: selectedGame.id,
          proxyName: effectiveProxy,
          config,
          confirmAnticheat: isHybridWarning(selectedAnalysis.anticheat),
          allowBackupForeign,
          upgradeGenARuntime:
            selectedAnalysis.dlssgGeneration === "genA" && upgradeGenARuntime,
        });
        setAnalyses((prev) => ({ ...prev, [selectedGame.id]: updated }));
        api
          .getOptiScalerStatus(selectedGame.id)
          .then((st) => {
            setOptiStatuses((prev) => ({ ...prev, [selectedGame.id]: st }));
            setOptiConfig(st.config);
          })
          .catch(() => {});
        api
          .getMfgUnlockerStatus(selectedGame.id)
          .then((st) =>
            setMfgStatuses((prev) => ({ ...prev, [selectedGame.id]: st }))
          )
          .catch(() => {});
        pushToast("ok", t.toastInstalled);
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setBusyAction(null);
      }
      return;
    }

    setBusyAction("save");
    try {
      let latest = selectedAnalysis;
      if (
        selectedAnalysis.installedProxy &&
        selectedProxy &&
        selectedProxy !== selectedAnalysis.installedProxy
      ) {
        latest = await api.switchGameProxy(
          selectedGame.id,
          selectedProxy,
          allowBackupForeign
        );
        setAnalyses((prev) => ({ ...prev, [selectedGame.id]: latest }));
      }
      latest = await api.applyGameIni(selectedGame.id, config);
      setAnalyses((prev) => ({ ...prev, [selectedGame.id]: latest }));
      pushToast("ok", t.toastConfigSaved);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleSwitchNextProxy = async () => {
    if (!selectedGame || !selectedAnalysis) return;
    const usable = selectedAnalysis.recommendation.candidates.filter(
      (c) =>
        c.availableInPackage &&
        !c.excludedForVulkan &&
        c.role.kind !== "foreignConflict"
    );
    if (usable.length <= 1) return;
    const currentProxy = selectedAnalysis.installedProxy || selectedProxy;
    const curIdx = usable.findIndex((c) => c.name === currentProxy);
    const next = usable[(curIdx + 1) % usable.length];
    if (!next || next.name === currentProxy) return;

    setBusyAction("switch");
    try {
      const updated = await api.switchGameProxy(
        selectedGame.id,
        next.name,
        false
      );
      setAnalyses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      setSelectedProxy(next.name);
      pushToast("ok", `${t.toastProxySwitched}: ${next.name}`);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleUpgrade = async () => {
    if (!selectedGame) return;
    setBusyAction("upgrade");
    try {
      const updated = await api.upgradeGameMod(selectedGame.id);
      setAnalyses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      pushToast("ok", t.toastUpgraded);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleUninstall = async () => {
    if (!selectedGame) return;
    setBusyAction("uninstall");
    try {
      const updated = await api.uninstallGameMod(selectedGame.id);
      setAnalyses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      setSelectedProxy(updated.recommendation.proxyName || "version.dll");
      pushToast("ok", t.toastUninstalled);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleInspectLog = async () => {
    if (!selectedGame) return;
    try {
      const diag = await api.inspectGameLog(selectedGame.id);
      setLogDiag(diag);
    } catch (e) {
      pushToast("err", String(e));
    }
  };

  const handleEnableLevel2 = async () => {
    if (!selectedGame || busyAction !== null) return;
    setBusyAction("save");
    const next = { ...config, loggingLevel: 2 };
    setConfig(next);
    try {
      const updated = await api.applyGameIni(selectedGame.id, next);
      setAnalyses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      const diag = await api.inspectGameLog(selectedGame.id);
      setLogDiag(diag);
      pushToast("ok", t.toastConfigSaved);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleChangeExe = async (exePath: string) => {
    if (!selectedGame) return;
    try {
      const updated = await api.setGameExe(selectedGame.id, exePath);
      setGames((prev) => prev.map((g) => (g.id === updated.id ? updated : g)));
      await refreshAllGameStatuses(updated.id, true);
    } catch (e) {
      pushToast("err", String(e));
    }
  };

  const handleRemoveManualGame = async () => {
    if (!selectedGame) return;
    const removedId = selectedGame.id;
    try {
      await api.removeGame(removedId);
      setGames((prev) => prev.filter((g) => g.id !== removedId));
      setAnalyses((prev) => {
        const next = { ...prev };
        delete next[removedId];
        return next;
      });
      setOptiStatuses((prev) => {
        const next = { ...prev };
        delete next[removedId];
        return next;
      });
      setMfgStatuses((prev) => {
        const next = { ...prev };
        delete next[removedId];
        return next;
      });
      setActiveGameId(null);
      setLogDiag(null);
    } catch (e) {
      pushToast("err", String(e));
    }
  };

  const handleSwapDll = async (
    targetPath: string,
    record: ManifestDllRecord
  ) => {
    if (!selectedGame) return;
    setBusyDllOp({ kind: record.kind, path: targetPath, op: "swap" });
    try {
      const updated = await api.swapGameDlss({
        gameId: selectedGame.id,
        targetPath,
        record,
      });
      setGameDlls((prev) => ({ ...prev, [selectedGame.id]: updated }));
      await refreshAnalysis(selectedGame.id, false);
      pushToast("ok", t.toastDllSwapped);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyDllOp(null);
    }
  };

  const handleRestoreDll = async (
    kind: SwappableDllKind,
    targetPath: string
  ) => {
    if (!selectedGame) return;
    setBusyDllOp({ kind, path: targetPath, op: "restore" });
    try {
      const updated = await api.restoreGameDlss({
        gameId: selectedGame.id,
        kind,
        targetPath,
      });
      setGameDlls((prev) => ({ ...prev, [selectedGame.id]: updated }));
      await refreshAnalysis(selectedGame.id, false);
      pushToast("ok", t.toastDllRestored);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyDllOp(null);
    }
  };

  const handleChangeDlssPreset = async (preset: DlssPresetOverride) => {
    if (!selectedGame) return;
    setSavingPreset(true);
    try {
      const status = await api.setGameDlssPreset(selectedGame.id, preset);
      setDlssPresets((prev) => ({ ...prev, [selectedGame.id]: status }));
      pushToast("ok", t.toastDlssPresetSaved);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setSavingPreset(false);
    }
  };

  const handleChangeDlssMfgDriver = async (mode: DlssMfgDriverOverride) => {
    if (!selectedGame) return;
    setSavingMfgOverride(true);
    try {
      const status = await api.setGameDlssMfgOverride(selectedGame.id, mode);
      setDlssMfgOverrides((prev) => ({ ...prev, [selectedGame.id]: status }));
      pushToast("ok", t.toastMfgDriverSaved);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setSavingMfgOverride(false);
    }
  };

  const handleInstallMfgUnlocker = async () => {
    if (!selectedGame) return;
    setBusyAction("mfgInstall");
    try {
      const updated = await api.installMfgUnlocker(selectedGame.id, mfgProxy);
      setMfgStatuses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      setMfgProxy(
        updated.activeProxy || updated.recommendedProxy || "version.dll"
      );
      await refreshAnalysis(selectedGame.id, false);
      api
        .getOptiScalerStatus(selectedGame.id)
        .then((st) => {
          setOptiStatuses((prev) => ({ ...prev, [selectedGame.id]: st }));
          setOptiConfig(st.config);
        })
        .catch(() => {});
      pushToast("ok", t.toastMfgUnlockerInstalled);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleUninstallMfgUnlocker = async () => {
    if (!selectedGame) return;
    setBusyAction("mfgUninstall");
    try {
      const updated = await api.uninstallMfgUnlocker(selectedGame.id);
      setMfgStatuses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      await refreshAnalysis(selectedGame.id, false);
      pushToast("ok", t.toastMfgUnlockerUninstalled);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleLaunchGame = async () => {
    if (!selectedGame || !selectedAnalysis) return;
    try {
      await api.launchGame(selectedAnalysis.exePath, selectedGame.id);
    } catch (e) {
      pushToast("err", String(e));
    }
  };

  const handleOpenFolderSafe = (dirPath: string) => {
    api.openFolder(dirPath).catch((e) => pushToast("err", String(e)));
  };

  const handleCheckAppUpdate = async () => {
    if (checkingUpdate || updatingApp) return;
    setCheckingUpdate(true);
    try {
      const info = await api.checkAppUpdate();
      if (info.available && info.latestVersion) {
        setAppUpdate(info);
        pushToast("ok", `${t.toastUpdateAvailableFound} (v${info.latestVersion})`);
      } else if (info.latestVersion) {
        setAppUpdate(info);
        pushToast("ok", `${t.toastUpToDate} (v${info.currentVersion})`);
      } else {
        pushToast("err", t.toastUpdateCheckFailed);
      }
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleInstallAppUpdate = async () => {
    if (!appUpdate) return;
    if (!appUpdate.downloadUrl) {
      if (appUpdate.releaseUrl) {
        api
          .openExternalUrl(appUpdate.releaseUrl)
          .catch((e) => pushToast("err", String(e)));
      }
      return;
    }
    setUpdatingApp(true);
    try {
      await api.installAppUpdate(appUpdate.downloadUrl);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setUpdatingApp(false);
    }
  };

  const handleRestoreAllGames = async () => {
    setRestoringAll(true);
    try {
      const summary = await api.restoreAllGames();
      setGameDlls({});
      await loadBootstrap();
      if (summary.skipped > 0) {
        pushToast("err", `${t.toastRestoredAll} (${summary.skipped})`);
      } else {
        pushToast("ok", t.toastRestoredAll);
      }
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setRestoringAll(false);
    }
  };

  const handleInstallOptiScaler = async () => {
    if (!selectedGame) return;
    setBusyAction("optiInstall");
    try {
      const updated = await api.installOptiScaler(selectedGame.id, optiConfig);
      setOptiStatuses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      setOptiConfig(updated.config);
      await refreshAnalysis(selectedGame.id, true);
      api
        .getMfgUnlockerStatus(selectedGame.id)
        .then((st) =>
          setMfgStatuses((prev) => ({ ...prev, [selectedGame.id]: st }))
        )
        .catch(() => {});
      pushToast("ok", t.toastOptiInstalled);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleUninstallOptiScaler = async () => {
    if (!selectedGame) return;
    setBusyAction("optiUninstall");
    try {
      const updated = await api.uninstallOptiScaler(selectedGame.id);
      setOptiStatuses((prev) => ({ ...prev, [selectedGame.id]: updated }));
      setOptiConfig(updated.config);
      await refreshAnalysis(selectedGame.id, false);
      pushToast("ok", t.toastOptiUninstalled);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyAction(null);
    }
  };

  const handleInstallArabicEntry = async (
    entry: ArabicPatchEntry,
    detectedGameRoot: string | null
  ) => {
    let targetRoot = detectedGameRoot;
    if (!targetRoot) {
      try {
        targetRoot = await api.pickFolder(t.arabicLocalSelectGame);
      } catch (e) {
        pushToast("err", String(e));
        return;
      }
      if (!targetRoot) return;
    }
    setBusyArabicKey(entry.id);
    try {
      await api.installArabicPatch(entry, targetRoot);
      const installed = await api.getInstalledArabicPatches();
      setInstalledArabic(installed);
      pushToast("ok", t.toastArabicInstalled);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyArabicKey(null);
    }
  };

  const handleRunArabicInstaller = async (
    entry: ArabicPatchEntry,
    detectedGameRoot: string | null
  ) => {
    let targetRoot = detectedGameRoot;
    if (!targetRoot) {
      try {
        targetRoot = await api.pickFolder(t.arabicLocalSelectGame);
      } catch (e) {
        pushToast("err", String(e));
        return;
      }
      if (!targetRoot) return;
    }
    setArabicDefenderNotice(null);
    setArabicInstallNote(null);
    setBusyArabicKey(entry.id);
    try {
      const res = await api.runArabicInstaller(entry, targetRoot);
      const installed = await api.getInstalledArabicPatches();
      setInstalledArabic(installed);
      if (res.doneMessage) {
        setArabicInstallNote({
          gameName: entry.name,
          message: res.doneMessage,
        });
      }
      pushToast(
        "ok",
        res.manifest ? t.toastArabicInstalled : t.toastArabicInstallerLaunched
      );
    } catch (e) {
      const msg = String(e);
      if (msg.includes("DEFENDER_THREAT")) {
        setArabicDefenderNotice({
          kind: "threat",
          gameName: entry.name,
          sourceUrl: entry.sourceUrl ?? null,
        });
        pushToast("err", t.arabicDefenderThreatTitle);
      } else if (msg.includes("DEFENDER_UNAVAILABLE")) {
        setArabicDefenderNotice({
          kind: "unavailable",
          gameName: entry.name,
          sourceUrl: entry.sourceUrl ?? null,
        });
        pushToast("err", t.arabicDefenderUnavailableTitle);
      } else {
        pushToast("err", msg);
      }
    } finally {
      setBusyArabicKey(null);
    }
  };

  const handleUninstallArabic = async (patchKey: string) => {
    setBusyArabicKey(patchKey);
    try {
      await api.uninstallArabicPatch(patchKey);
      const installed = await api.getInstalledArabicPatches();
      setInstalledArabic(installed);
      pushToast("ok", t.toastArabicRemoved);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusyArabicKey(null);
    }
  };

  const handleInstallLocalArabic = useCallback(
    async (droppedPatchPath?: string) => {
      let gameRoot: string | null = null;
      let patchPath: string | null = droppedPatchPath ?? null;
      try {
        gameRoot = await api.pickFolder(
          dict[langRef.current].arabicLocalSelectGame
        );
        if (!gameRoot) return;
        if (!patchPath) {
          patchPath = await api.pickArabicPatchFile(
            dict[langRef.current].arabicLocalPickPatch
          );
          if (!patchPath) return;
        }
      } catch (e) {
        pushToast("err", String(e));
        return;
      }
      const gameName = gameRoot.split(/[\\/]/).filter(Boolean).pop() ?? "Game";
      const slug = gameName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      // Deterministic FNV-1a hash of normalized path prevents collisions on Arabic/non-ASCII folder names
      const normPath = gameRoot.replace(/\\/g, "/").toLowerCase();
      let h = 2166136261;
      for (let i = 0; i < normPath.length; i++) {
        h ^= normPath.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      const hashSuffix = (h >>> 0).toString(16).padStart(8, "0");
      const gameId = slug ? `${slug}-${hashSuffix}` : `game-${hashSuffix}`;
      setBusyArabicKey(`local-${gameId}`);
      try {
        await api.installLocalArabicPatch({
          patchPath,
          gameRoot,
          gameName,
          gameId,
        });
        const installed = await api.getInstalledArabicPatches();
        setInstalledArabic(installed);
        pushToast("ok", dict[langRef.current].toastArabicInstalled);
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setBusyArabicKey(null);
      }
    },
    [pushToast]
  );

  const handleInstallSaveEntry = async (
    entry: SaveFileEntry,
    resolvedDir: string | null,
    matchedGameId: string | null
  ) => {
    let targetDir = resolvedDir;
    if (!targetDir) {
      try {
        targetDir = await api.pickFolder(t.savesLocalSelectTarget);
      } catch (e) {
        pushToast("err", String(e));
        return;
      }
      if (!targetDir) return;
    }
    setBusySaveKey(entry.id);
    try {
      const manifest = await api.installSaveFile(
        entry.id,
        targetDir,
        matchedGameId
      );
      const installed = await api.getInstalledSaves();
      setInstalledSaves(installed);
      pushToast(
        "ok",
        manifest.reboundSteamId
          ? t.toastSaveInstalledRebound
          : t.toastSaveInstalled
      );
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusySaveKey(null);
    }
  };

  const handleRestoreSave = async (saveKey: string) => {
    setBusySaveKey(saveKey);
    try {
      await api.restoreSaveFile(saveKey);
      const installed = await api.getInstalledSaves();
      setInstalledSaves(installed);
      pushToast("ok", t.toastSaveRestored);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusySaveKey(null);
    }
  };

  const handleInstallLocalSave = useCallback(
    async (droppedSavePath?: string) => {
      let targetDir: string | null = null;
      let savePath: string | null = droppedSavePath ?? null;
      try {
        targetDir = await api.pickFolder(
          dict[langRef.current].savesLocalSelectTarget
        );
        if (!targetDir) return;
        if (!savePath) {
          savePath = await api.pickSaveFile(
            dict[langRef.current].savesLocalPickFile
          );
          if (!savePath) return;
        }
      } catch (e) {
        pushToast("err", String(e));
        return;
      }
      const folderName =
        targetDir.split(/[\\/]/).filter(Boolean).pop() ?? "Save";
      const fileName =
        savePath.split(/[\\/]/).filter(Boolean).pop() ?? "Local Save";
      const slug = folderName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const normPath = targetDir.replace(/\\/g, "/").toLowerCase();
      let h = 2166136261;
      for (let i = 0; i < normPath.length; i++) {
        h ^= normPath.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
      const hashSuffix = (h >>> 0).toString(16).padStart(8, "0");
      const saveId = slug ? `${slug}-${hashSuffix}` : `save-${hashSuffix}`;
      setBusySaveKey(`local-${saveId}`);
      try {
        const manifest = await api.installLocalSaveFile({
          savePath,
          targetDir,
          gameName: folderName,
          saveTitle: fileName,
          saveId,
        });
        const installed = await api.getInstalledSaves();
        setInstalledSaves(installed);
        pushToast(
          "ok",
          manifest.reboundSteamId
            ? dict[langRef.current].toastSaveInstalledRebound
            : dict[langRef.current].toastSaveInstalled
        );
      } catch (e) {
        pushToast("err", String(e));
      } finally {
        setBusySaveKey(null);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;
    getCurrentWebview()
      .onDragDropEvent((event) => {
        if (disposed) return;
        if (event.payload.type === "over") {
          setDragging(true);
        } else if (event.payload.type === "leave") {
          setDragging(false);
        } else if (event.payload.type === "drop") {
          setDragging(false);
          if (
            busyActionRef.current !== null ||
            busyModOpRef.current !== null ||
            busyArabicKeyRef.current !== null ||
            busySaveKeyRef.current !== null
          ) {
            return;
          }
          const first = event.payload.paths?.[0];
          if (!first) return;
          const ext = getLowerExtension(first);
          const section = activeSectionRef.current;

          if (section === "mods") {
            const targetModGameId = activeModsGameIdRef.current;
            if (targetModGameId) {
              if (
                !gameModStatusesRef.current[targetModGameId]?.nexusDirectMatch
              ) {
                pushToast(
                  "err",
                  dict[langRef.current].toastDropModGameUnsupported
                );
                return;
              }
              void handleInstallGameModFile(targetModGameId, first);
              return;
            }
            if (MOD_ARCHIVE_EXTENSIONS.has(ext)) {
              pushToast(
                "err",
                dict[langRef.current].toastDropSelectModGameFirst
              );
              return;
            }
            void handleAddManualPath(first, true);
            return;
          }

          if (section === "arabic") {
            if (LOCAL_ARABIC_EXTENSIONS.has(ext)) {
              void handleInstallLocalArabic(first);
            } else {
              pushToast(
                "err",
                dict[langRef.current].toastDropArabicUnsupportedExt
              );
            }
            return;
          }

          if (section === "saves") {
            void handleInstallLocalSave(first);
            return;
          }

          // section === "library"
          if (ext === "zip") {
            void handleImportSpecificZip(first);
          } else if (MOD_ARCHIVE_EXTENSIONS.has(ext) && ext !== "exe") {
            pushToast("err", dict[langRef.current].toastDropNotEngineZip);
          } else {
            void handleAddManualPath(first, false);
          }
        }
      })
      .then((fn) => {
        if (disposed) {
          fn();
        } else {
          unlisten = fn;
        }
      })
      .catch(() => {});
    return () => {
      disposed = true;
      if (unlisten) unlisten();
    };
  }, [
    handleImportSpecificZip,
    handleAddManualPath,
    handleInstallGameModFile,
    handleInstallLocalArabic,
    handleInstallLocalSave,
    pushToast,
  ]);

  const handleInstallLocalSaveForGame = async (
    gameName: string,
    detectedDir: string | null
  ) => {
    let targetDir = detectedDir;
    let savePath: string | null = null;
    try {
      if (!targetDir) {
        targetDir = await api.pickFolder(t.savesLocalSelectTarget);
        if (!targetDir) return;
      }
      savePath = await api.pickSaveFile(t.savesLocalPickFile);
      if (!savePath) return;
    } catch (e) {
      pushToast("err", String(e));
      return;
    }
    const fileName = savePath.split(/[\\/]/).filter(Boolean).pop() ?? "Local Save";
    const slug = gameName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const normPath = targetDir.replace(/\\/g, "/").toLowerCase();
    let h = 2166136261;
    for (let i = 0; i < normPath.length; i++) {
      h ^= normPath.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const hashSuffix = (h >>> 0).toString(16).padStart(8, "0");
    const saveId = slug ? `${slug}-${hashSuffix}` : `save-${hashSuffix}`;
    setBusySaveKey(`local-${saveId}`);
    try {
      const manifest = await api.installLocalSaveFile({
        savePath,
        targetDir,
        gameName,
        saveTitle: fileName,
        saveId,
      });
      const installed = await api.getInstalledSaves();
      setInstalledSaves(installed);
      pushToast(
        "ok",
        manifest.reboundSteamId
          ? t.toastSaveInstalledRebound
          : t.toastSaveInstalled
      );
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusySaveKey(null);
    }
  };

  const handleExportGameSave = async (
    gameName: string,
    detectedDir: string | null
  ) => {
    let sourceDir = detectedDir;
    let destZipPath: string | null = null;
    try {
      if (!sourceDir) {
        sourceDir = await api.pickFolder(t.savesExportSelectSource);
        if (!sourceDir) return;
      }
      const cleanName =
        gameName
          .replace(/[<>:"/\\|?*]+/g, "")
          .trim()
          .replace(/\s+/g, "-") || "save";
      destZipPath = await api.pickSaveExportZip(
        t.savesExportSaveDialog,
        `${cleanName}-save-backup.zip`
      );
      if (!destZipPath) return;
    } catch (e) {
      pushToast("err", String(e));
      return;
    }
    setBusySaveKey("export");
    try {
      await api.exportSaveFolder(sourceDir, destZipPath);
      pushToast("ok", t.toastSaveExported);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusySaveKey(null);
    }
  };

  const handleExportLocalSave = async () => {
    let sourceDir: string | null = null;
    let destZipPath: string | null = null;
    try {
      sourceDir = await api.pickFolder(t.savesExportSelectSource);
      if (!sourceDir) return;
      const folderName = sourceDir.split(/[\\/]/).filter(Boolean).pop() ?? "save";
      destZipPath = await api.pickSaveExportZip(
        t.savesExportSaveDialog,
        `${folderName}-backup.zip`
      );
      if (!destZipPath) return;
    } catch (e) {
      pushToast("err", String(e));
      return;
    }
    setBusySaveKey("export");
    try {
      await api.exportSaveFolder(sourceDir, destZipPath);
      pushToast("ok", t.toastSaveExported);
    } catch (e) {
      pushToast("err", String(e));
    } finally {
      setBusySaveKey(null);
    }
  };

  const swappedGameIds = useMemo(() => {
    const out: Record<string, boolean> = {};
    for (const [gid, list] of Object.entries(gameDlls)) {
      if (list.some((d) => d.hasBackup)) {
        out[gid] = true;
      }
    }
    return out;
  }, [gameDlls]);

  const modifiedGamesCount = useMemo(
    () =>
      games.filter(
        (g) =>
          analyses[g.id]?.installed ||
          analyses[g.id]?.hasSwappedDlls ||
          swappedGameIds[g.id] ||
          optiStatuses[g.id]?.installed ||
          mfgStatuses[g.id]?.installed
      ).length,
    [games, analyses, swappedGameIds, optiStatuses, mfgStatuses]
  );

  const knownOptiVersion = useMemo(() => {
    for (const s of Object.values(optiStatuses)) {
      if (s?.engineVersion) return s.engineVersion;
      if (s?.installedVersion) return s.installedVersion;
    }
    return null;
  }, [optiStatuses]);

  if (!boot) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 bg-[var(--bg-canvas)] px-6 text-center">
        {bootError ? (
          <>
            <p className="text-[14px] text-[#f29ca0] max-w-md">{bootError}</p>
            <button
              type="button"
              onClick={() => void loadBootstrap()}
              className="h-9 px-4 rounded-lg bg-[#ededed] hover:bg-white text-[#141415] text-[14px] font-medium cursor-pointer"
            >
              {t.scanGames}
            </button>
          </>
        ) : (
          <span className="text-[15px] text-[#a1a1a6]">...</span>
        )}
      </div>
    );
  }

  const caps = activePackage?.capabilities ?? EMPTY_CAPS;
  const isXess = config.engine.toUpperCase() === "XESS";
  const isBlocked =
    isOnlineBlocked(selectedAnalysis?.anticheat) ||
    isOnlineBlocked(selectedGame?.anticheat);
  const isHybrid =
    !isBlocked &&
    (isHybridWarning(selectedAnalysis?.anticheat) ||
      isHybridWarning(selectedGame?.anticheat));
  const blockedNames =
    selectedAnalysis?.anticheat?.names?.length
      ? selectedAnalysis.anticheat.names
      : selectedGame?.anticheat?.names ?? [];
  const selectedArtwork = activeGameId ? artworks[activeGameId] : undefined;

  return (
    <div className="h-full flex bg-[var(--bg-canvas)] text-[#ededee] relative overflow-hidden">
      <Sidebar
        t={t}
        system={boot.system}
        appVersion={boot.appVersion}
        appUpdate={appUpdate}
        activeSection={activeSection}
        gamesCount={games.length}
        arabicCount={arabicCatalog?.games?.length ?? null}
        savesCount={saveCatalog?.saves?.length ?? null}
        modsCount={modCatalog.length > 0 ? modCatalog.length : null}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          if (sec === "library") setActiveGameId(null);
          if (sec === "saves") setSavesResetTick((n) => n + 1);
          if (sec === "mods") {
            setActiveModsGameId(null);
            setModsResetTick((n) => n + 1);
          }
          if (sec === "settings") {
            setSettingsInitialTab("general");
            void loadStorageInfo();
          }
        }}
        onOpenSystemSettings={() => {
          setSettingsInitialTab("system");
          setActiveSection("settings");
          void loadStorageInfo();
        }}
        onOpenDiscord={() => {
          api
            .openExternalUrl(DISCORD_URL)
            .catch((e) => pushToast("err", String(e)));
        }}
        onOpenSupport={() => setShowSupport(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {/* App self-update bar (shown ONLY when a newer GitHub release exists) */}
        {appUpdate?.available && appUpdate.latestVersion && (
          <div className="px-8 py-2.5 bg-[var(--bg-surface)] border-b border-white/[0.075] space-y-2">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2.5 text-[13px] text-[#ededee]">
                <span className="w-[7px] h-[7px] rounded-full bg-[var(--accent)] shrink-0" />
                <span>
                  {t.appUpdateAvailable} (
                  <bdi dir="ltr" className="font-mono-data text-[#ededee]">
                    v{appUpdate.latestVersion}
                  </bdi>
                  )
                </span>
              </div>
              <button
                type="button"
                disabled={updatingApp}
                onClick={() => void handleInstallAppUpdate()}
                className="h-7 px-3 rounded-lg bg-[#e2e2e6] hover:bg-white disabled:opacity-50 text-[#121214] text-[12px] font-semibold cursor-pointer shrink-0"
              >
                {updatingApp ? t.appUpdating : t.appUpdateNow}
              </button>
            </div>
            {updatingApp && downloadsByTask["appUpdate"] && (
              <DownloadProgressBar
                t={t}
                progress={downloadsByTask["appUpdate"]}
                compact
              />
            )}
          </div>
        )}

        {/* Quiet Windows HAGS notice bar (shown ONLY on NVIDIA RTX when HAGS is off) */}
        {boot.system.gpuFamily === "nvidiaRtx" &&
          boot.system.hags === "disabled" && (
            <div className="px-8 py-2.5 bg-[var(--bg-surface)] border-b border-white/[0.075] flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2.5 text-[13px] text-[#ededee]">
                <span className="w-[7px] h-[7px] rounded-full bg-[#d49b4b] shrink-0" />
                <span>{t.hagsFixBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  api.openHagsSettings().catch((e) => pushToast("err", String(e)));
                }}
                className="h-7 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.14] text-[#ededee] text-[12px] font-medium cursor-pointer shrink-0"
              >
                {t.hagsFixButton}
              </button>
            </div>
          )}

        {/* Shown ONLY on first-ever launch while silently fetching engine in background */}
        {!activePackage && syncingEngine && (
          <div className="px-8 py-2.5 bg-[var(--bg-surface)] border-b border-white/[0.075] space-y-2">
            <div className="text-[13px] text-[#9c9ca5]">
              {t.engineSyncingHint}
            </div>
            {downloadsByTask["engine"] && (
              <DownloadProgressBar
                t={t}
                progress={downloadsByTask["engine"]}
                compact
              />
            )}
          </div>
        )}

        {/* SECTION: Settings Page */}
        {activeSection === "settings" ? (
          <SettingsView
            t={t}
            lang={lang}
            initialTab={settingsInitialTab}
            prefs={uiPrefs}
            system={boot.system}
            appVersion={boot.appVersion}
            appUpdate={appUpdate}
            checkingUpdate={checkingUpdate}
            updatingApp={updatingApp}
            activePackage={activePackage}
            optiscalerVersion={knownOptiVersion}
            arabicCount={arabicCatalog?.games?.length ?? 0}
            customScanDirs={boot.customScanDirs}
            scanning={scanning}
            storageInfo={storageInfo}
            clearingCache={clearingCache}
            restoringAll={restoringAll}
            modifiedGamesCount={modifiedGamesCount}
            syncingAll={syncingAll}
            onChangePrefs={handleChangePrefs}
            onSetLang={(next) => void handleSetLang(next)}
            onAddCustomScanDir={handleAddCustomScanDir}
            onRemoveCustomScanDir={handleRemoveCustomScanDir}
            onScanGames={() => void handleScanGames(false)}
            onOpenHagsSettings={() => {
              api.openHagsSettings().catch((e) => pushToast("err", String(e)));
            }}
            onSyncEnginesAndCatalogs={() => void handleSyncAllEnginesAndCatalogs()}
            onOpenDataFolder={handleOpenFolderSafe}
            onClearCache={() => void handleClearCache()}
            onRefreshStorage={() => void loadStorageInfo()}
            onRestoreAll={() => void handleRestoreAllGames()}
            onCheckAppUpdate={() => void handleCheckAppUpdate()}
            onInstallAppUpdate={() => void handleInstallAppUpdate()}
            onOpenWhatsNew={() => setShowWhatsNew(true)}
            onOpenExternal={(url) => {
              api.openExternalUrl(url).catch((e) => pushToast("err", String(e)));
            }}
          />
        ) : activeSection === "arabic" ? (
        <ArabicPatchesView
          t={t}
          lang={lang}
          catalog={arabicCatalog}
          loading={loadingArabic}
          games={games}
          installedManifests={installedArabic}
          busyPatchKey={busyArabicKey}
          downloadProgress={downloadsByTask["arabicPatch"] ?? null}
          defenderNotice={arabicDefenderNotice}
          onDismissDefenderNotice={() => setArabicDefenderNotice(null)}
          installNote={arabicInstallNote}
          onDismissInstallNote={() => setArabicInstallNote(null)}
          onRefresh={() => {
            void loadArabicCatalog(true);
            void handleScanGames(true);
          }}
          onInstallEntry={(entry, root) =>
            void handleInstallArabicEntry(entry, root)
          }
          onRunInstaller={(entry, root) =>
            void handleRunArabicInstaller(entry, root)
          }
          onUninstallPatch={(key) => void handleUninstallArabic(key)}
          onInstallLocalPatch={() => void handleInstallLocalArabic()}
          onOpenExternal={(url) => {
            api.openExternalUrl(url).catch((e) => pushToast("err", String(e)));
          }}
        />
      ) : activeSection === "saves" ? (
        <SaveFilesView
          t={t}
          lang={lang}
          catalog={saveCatalog}
          loading={loadingSaves}
          games={games}
          installedManifests={installedSaves}
          busySaveKey={busySaveKey}
          downloadProgress={downloadsByTask["saveFile"] ?? null}
          resetSignal={savesResetTick}
          onRefresh={() => {
            void loadSaveCatalog(true);
            void handleScanGames(true);
          }}
          onInstallEntry={(entry, resolvedDir, matchedGameId) =>
            void handleInstallSaveEntry(entry, resolvedDir, matchedGameId)
          }
          onRestoreSave={(key) => void handleRestoreSave(key)}
          onInstallLocalSave={() => void handleInstallLocalSave()}
          onExportLocalSave={() => void handleExportLocalSave()}
          onExportGameSave={(gameName, detectedDir) =>
            void handleExportGameSave(gameName, detectedDir)
          }
          onInstallLocalSaveForGame={(gameName, detectedDir) =>
            void handleInstallLocalSaveForGame(gameName, detectedDir)
          }
          onOpenFolder={handleOpenFolderSafe}
          onOpenExternal={(url) => {
            api.openExternalUrl(url).catch((e) => pushToast("err", String(e)));
          }}
        />
      ) : activeSection === "mods" ? (
        <ModsSectionView
          t={t}
          lang={lang}
          games={games}
          modCatalog={modCatalog}
          artworks={artworks}
          analyses={analyses}
          modStatuses={gameModStatuses}
          selectedGameId={activeModsGameId}
          pendingInspection={pendingModInspection}
          resetSignal={modsResetTick}
          scanning={scanning}
          busyOp={busyModOp}
          downloadProgress={downloadsByTask["gameMod"] ?? null}
          onSelectGame={handleSelectModsGame}
          onScanGames={() => void handleScanGames(false)}
          onAddFolder={handlePickFolderForMods}
          onOpenNexus={(url) => {
            api.openExternalUrl(url).catch((e) => pushToast("err", String(e)));
          }}
          onOpenDiscord={() => {
            api
              .openExternalUrl(DISCORD_URL)
              .catch((e) => pushToast("err", String(e)));
          }}
          onPickAndInstallMod={(gid) => void handlePickAndInstallGameMod(gid)}
          onInstallPrerequisite={(gid, pid) =>
            void handleInstallModPrerequisite(pid, gid)
          }
          onLaunchTool={(toolPath) => void handleLaunchModTool(toolPath)}
          onConfirmPendingInstall={(gid, fp) =>
            void handleInstallGameModFile(gid, fp, true)
          }
          onDismissPendingInspection={() => setPendingModInspection(null)}
          onUninstallMod={(gid, mid) =>
            void handleUninstallGameModEntry(mid, gid)
          }
          onOpenFolder={handleOpenFolderSafe}
          onLaunchGame={(g) => {
            api
              .launchGame(g.exePath, g.id)
              .catch((e) => pushToast("err", String(e)));
          }}
        />
      ) : !selectedGame ? (
        <GameLibraryView
          t={t}
          lang={lang}
          games={games}
          artworks={artworks}
          analyses={analyses}
          optiStatuses={optiStatuses}
          mfgStatuses={mfgStatuses}
          swappedGameIds={swappedGameIds}
          installedArabic={installedArabic}
          modStatuses={gameModStatuses}
          hideBlockedGames={uiPrefs.hideBlockedGames}
          scanning={scanning}
          onOpenGame={(id) => void handleOpenGame(id)}
          onLaunchGame={(g) => {
            api
              .launchGame(g.exePath, g.id)
              .catch((e) => pushToast("err", String(e)));
          }}
          onScanGames={() => void handleScanGames(false)}
          onAddFolder={handlePickFolder}
        />
      ) : (
        /* VIEW 2: Calm Game Detail Workspace (Crisp Thumbnail Header + Flat Hairline Tabs) */
        <div dir="ltr" className="flex-1 overflow-y-auto">
          <div
            dir={lang === "en" ? "ltr" : "rtl"}
            className="max-w-[1120px] mx-auto px-10 py-7 space-y-6"
          >
            {/* Breadcrumb */}
            <div>
              <button
                type="button"
                onClick={() => setActiveGameId(null)}
                className="inline-flex items-center gap-1.5 text-[12.5px] text-[#71717a] hover:text-[#ededee] transition-colors cursor-pointer"
              >
                <ArrowLeft
                  className="w-3.5 h-3.5 icon-directional"
                  strokeWidth={1.7}
                />
                <span>{t.backToLibrary}</span>
              </button>
            </div>

            {/* Clean Crisp Thumbnail Game Header (ZERO muddy banner wash!) */}
            <header className="flex items-center justify-between gap-5 flex-wrap pb-2">
              <div className="flex items-center gap-4 min-w-0">
                {(selectedArtwork?.coverDataUri ||
                  selectedArtwork?.heroDataUri) && (
                  <div className="w-[108px] h-[50px] rounded-[7px] overflow-hidden border border-white/[0.14] bg-[#0c0c0e] shrink-0">
                    <img
                      src={
                        selectedArtwork.coverDataUri ??
                        selectedArtwork.heroDataUri ??
                        ""
                      }
                      alt=""
                      className={`w-full h-full object-cover ${
                        isBlocked ? "grayscale-[65%] opacity-70" : ""
                      }`}
                    />
                  </div>
                )}

                <div className="min-w-0 space-y-0.5">
                  <h1 className="text-[22px] font-semibold leading-[1.25] text-[#ededee] truncate">
                    <bdi>{selectedGame.name}</bdi>
                  </h1>
                  <div className="flex items-center gap-2 text-[12.5px] text-[#71717a] flex-wrap">
                    <span className="font-mono-data">
                      {t.sourceLabels[selectedGame.source] ??
                        selectedGame.source}
                    </span>
                    {selectedAnalysis && (
                      <>
                        <span>·</span>
                        <span className="font-mono-data">
                          {selectedAnalysis.graphicsApi === "d3d12"
                            ? "DirectX 12"
                            : selectedAnalysis.graphicsApi === "vulkanOnly"
                              ? "Vulkan"
                              : "Auto"}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    {isBlocked ? (
                      <span className="text-[#f29ca0]">{t.blockedBadge}</span>
                    ) : selectedAnalysis?.installed ||
                      selectedAnalysis?.hasSwappedDlls ||
                      (activeGameId && swappedGameIds[activeGameId]) ||
                      (activeGameId && optiStatuses[activeGameId]?.installed) ||
                      (activeGameId && mfgStatuses[activeGameId]?.installed) ? (
                      <span className="text-[#4cc38a]">
                        {selectedAnalysis?.installedExternal
                          ? t.installedExternalBadge
                          : t.installedBadge}
                      </span>
                    ) : (
                      <span>{t.notInstalledBadge}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {selectedGame.source === "manual" && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleRemoveManualGame()}
                    className="h-[34px] px-3 rounded-lg bg-transparent hover:bg-[#e5484d]/12 disabled:opacity-45 border border-[#e5484d]/32 text-[12.5px] font-medium text-[#f29ca0] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>{t.removeGame}</span>
                  </button>
                )}

                {selectedAnalysis && (
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenFolderSafe(selectedAnalysis.exeDir)
                    }
                    className="h-[34px] px-3 rounded-lg bg-transparent hover:bg-white/[0.04] border border-white/[0.14] text-[12.5px] font-medium text-[#9c9ca5] hover:text-[#ededee] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" strokeWidth={1.6} />
                    <span>{t.openFolder}</span>
                  </button>
                )}

                {!isBlocked && selectedAnalysis && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleLaunchGame()}
                    className="h-[34px] px-3.5 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] disabled:opacity-45 border border-white/[0.14] text-[#ededee] text-[13px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" strokeWidth={1.9} />
                    <span>{t.launchGame}</span>
                  </button>
                )}
              </div>
            </header>

            {/* Detail Body */}
            <div className="space-y-6">
              {isBlocked ? (
                <NoticeBanner tone="danger" title={t.antiCheatBlockedTitle}>
                  <div className="space-y-3">
                    <p>{t.antiCheatBlockedBody}</p>
                    {blockedNames.length > 0 && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[12px] text-[#71717a]">
                          {t.antiCheatDetectedLabel}:
                        </span>
                        {blockedNames.map((name) => (
                          <bdi
                            key={name}
                            dir="ltr"
                            className="font-mono-data text-[12px] text-[#ededee]"
                          >
                            {name}
                          </bdi>
                        ))}
                      </div>
                    )}
                    <p className="text-[12.5px] text-[#71717a] pt-2 border-t border-white/[0.075]">
                      {t.antiCheatSafeNote}
                    </p>
                  </div>
                </NoticeBanner>
              ) : !selectedAnalysis ? (
                <div className="py-10 text-[14px] text-[#9c9ca5]">...</div>
              ) : (
                <>
                  {/* Persistent Story/Offline Warning for Hybrid Games */}
                  {isHybrid && (
                    <NoticeBanner
                      tone="warn"
                      title={
                        <>
                          {t.hybridWarningTitle}
                          {blockedNames.length > 0 && (
                            <bdi
                              dir="ltr"
                              className="font-mono-data text-[12px] text-[#71717a] ms-2"
                            >
                              ({blockedNames.join(" / ")})
                            </bdi>
                          )}
                        </>
                      }
                    >
                      {t.hybridWarningBody}
                    </NoticeBanner>
                  )}

                  {/* Primary Feature Tabs */}
                  <div className="flex items-center gap-7 border-b border-white/[0.075] overflow-x-auto">
                    {(boot.system.gpuFamily === "nvidiaRtx"
                      ? ([
                          ["frameGen", t.tabFrameGen],
                          ["optiscaler", t.tabOptiScaler],
                          ["swapper", t.tabDlssSwapper],
                        ] as const)
                      : ([
                          ["optiscaler", t.tabOptiScaler],
                          ["swapper", t.tabDlssSwapper],
                        ] as const)
                    ).map(([tabKey, tabLabel]) => (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => setActiveTab(tabKey)}
                        className={`pb-3 text-[13.5px] border-b-2 transition-colors cursor-pointer shrink-0 font-medium ${
                          activeTab === tabKey
                            ? "border-[#ededee] text-[#ededee]"
                            : "border-transparent text-[#71717a] hover:text-[#ededee]"
                        }`}
                      >
                        <bdi>{tabLabel}</bdi>
                      </button>
                    ))}
                  </div>

                {activeTab === "optiscaler" ? (
                  <OptiScalerTab
                    t={t}
                    gpuFamily={boot.system.gpuFamily}
                    status={optiStatuses[selectedGame.id] ?? null}
                    config={optiConfig}
                    busy={busyAction}
                    downloadProgress={downloadsByTask["optiscaler"] ?? null}
                    onChangeConfig={setOptiConfig}
                    onInstall={() => void handleInstallOptiScaler()}
                    onUninstall={() => void handleUninstallOptiScaler()}
                    onOpenFolder={() =>
                      handleOpenFolderSafe(selectedAnalysis.exeDir)
                    }
                  />
                ) : activeTab === "swapper" ? (
                  <DlssSwapperTab
                    t={t}
                    gameRoot={selectedGame.rootDir}
                    dlls={gameDlls[selectedGame.id] ?? []}
                    manifest={manifest}
                    loadingManifest={loadingManifest}
                    busyDllOp={busyDllOp}
                    downloadsByTask={downloadsByTask}
                    dlssPreset={dlssPresets[selectedGame.id] ?? null}
                    savingPreset={savingPreset}
                    onRefreshManifest={() => void loadManifest(true)}
                    onSwap={handleSwapDll}
                    onRestore={handleRestoreDll}
                    onChangeDlssPreset={(preset) =>
                      void handleChangeDlssPreset(preset)
                    }
                  />
                ) : boot.system.gpuTier === "rtx40Ada" ? (
                  <Rtx40MfgTab
                    t={t}
                    lang={lang}
                    status={mfgStatuses[selectedGame.id] ?? null}
                    selectedProxy={mfgProxy}
                    busy={busyAction}
                    downloadProgress={downloadsByTask["mfgUnlocker"] ?? null}
                    onChangeProxy={setMfgProxy}
                    onInstall={() => void handleInstallMfgUnlocker()}
                    onUninstall={() => void handleUninstallMfgUnlocker()}
                    onLaunchGame={() => void handleLaunchGame()}
                    onOpenFolder={() =>
                      handleOpenFolderSafe(selectedAnalysis.exeDir)
                    }
                  />
                ) : (
                  /* Asymmetric 2-Column Frame Gen Workspace */
                  <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-8 items-start">
                    {/* Main Settings Column */}
                    <div className="space-y-7 min-w-0">
                      {/* Contextual Notices */}
                      {selectedAnalysis.needsUpgrade && activePackage && (
                        <div className="pb-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
                          <span className="text-[14px] text-[#ededed]">
                            {t.upgradeAvailable} (
                            <bdi dir="ltr" className="font-mono-data">
                              {activePackage.version}
                            </bdi>
                            )
                          </span>
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={handleUpgrade}
                            className="h-8 px-3.5 rounded-lg bg-[#ededed] hover:bg-white text-[#141415] text-[13px] font-medium cursor-pointer shrink-0"
                          >
                            {t.upgradeNow}
                          </button>
                        </div>
                      )}

                      {/* Native Frame Generation Requirement + RTX 2000/3000 Unlock Notice */}
                      {selectedAnalysis.dlssgGeneration === "notFound" ? (
                        <NoticeBanner
                          tone="warn"
                          title={t.fgNotFoundWarningTitle}
                          actionLabel={t.openOptiScalerAction}
                          onAction={() => setActiveTab("optiscaler")}
                        >
                          {t.fgNotFoundWarningBody}
                        </NoticeBanner>
                      ) : (
                        <NoticeBanner
                          tone="info"
                          variant="flat"
                          title={t.fgNativeRequirementTitle}
                        >
                          {t.fgNativeRequirementBody}
                        </NoticeBanner>
                      )}

                      {selectedAnalysis.dlssgGeneration === "genA" && (
                        <NoticeBanner tone="warn" title={t.genAUpgradeNote}>
                          {selectedAnalysis.dlssgPath &&
                            !selectedAnalysis.installed && (
                              <div className="flex items-center justify-between gap-4 pt-2">
                                <span className="text-[#ededee]">
                                  {t.genAUpgradeToggle}
                                </span>
                                <ToggleSwitch
                                  checked={upgradeGenARuntime}
                                  onChange={setUpgradeGenARuntime}
                                  ariaLabel={t.genAUpgradeToggle}
                                />
                              </div>
                            )}
                        </NoticeBanner>
                      )}

                      {selectedAnalysis.graphicsApi === "vulkanOnly" && (
                        <NoticeBanner tone="warn" variant="flat">
                          {t.vulkanWarning}
                        </NoticeBanner>
                      )}

                      {selectedAnalysis.legacyProxies.length > 0 && (
                        <NoticeBanner tone="info" variant="flat">
                          {t.legacyCleanupNotice}
                        </NoticeBanner>
                      )}

                      {/* RTX 5000 Native Driver Multi-Frame Gen Override */}
                      {boot.system.gpuTier === "rtx50Blackwell" &&
                        dlssMfgOverrides[selectedGame.id]?.supported && (
                        <section className="p-5 rounded-xl bg-[#1a1a1c] border border-white/[0.08] space-y-4">
                          <div className="space-y-1">
                            <div className="text-[15px] font-medium text-[#ededed]">
                              {t.rtx50MfgCardTitle}
                            </div>
                            <p className="text-[14px] text-[#a1a1a6] leading-[1.7]">
                              {t.rtx50MfgCardDesc}
                            </p>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#141415] border border-white/[0.08]">
                            {(
                              [
                                { val: "default", label: t.rtx50MfgDefault },
                                { val: "x2", label: "2X" },
                                { val: "x3", label: "3X" },
                                { val: "x4", label: "4X" },
                              ] as const
                            ).map((opt) => {
                              const currentMode =
                                dlssMfgOverrides[selectedGame.id]?.mode ??
                                "default";
                              const active = currentMode === opt.val;
                              return (
                                <button
                                  key={opt.val}
                                  type="button"
                                  disabled={savingMfgOverride}
                                  onClick={() =>
                                    void handleChangeDlssMfgDriver(opt.val)
                                  }
                                  className={`h-9 rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                                    active
                                      ? "bg-[#2a2a2e] border border-white/[0.18] text-[#ededed]"
                                      : "text-[#a1a1a6] hover:text-[#ededed]"
                                  }`}
                                >
                                  <bdi>{opt.label}</bdi>
                                </button>
                              );
                            })}
                          </div>
                          <p className="text-[13px] text-[#7e7e85] leading-[1.6]">
                            {t.rtx50MfgProxyHint}
                          </p>
                        </section>
                      )}

                      {/* Flat Hairline Radio List for Mode (breaks AI 3-equal-card template) */}
                      <section className="space-y-3">
                        <h2 className="text-[14px] font-medium text-[#a1a1a6]">
                          {t.modeSectionTitle}
                        </h2>
                        <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
                          {(
                            [
                              [
                                "recommended",
                                t.presetRecommended,
                                t.presetRecommendedDesc,
                                false,
                              ],
                              [
                                "maxPerformance",
                                t.presetMaxPerf,
                                t.presetMaxPerfDesc,
                                false,
                              ],
                              [
                                "xess4x",
                                t.presetXess,
                                t.presetXessDesc,
                                !caps.hasXefg,
                              ],
                            ] as const
                          ).map(([key, title, desc, disabled]) => {
                            const selected = activePreset === key;
                            return (
                              <button
                                key={key}
                                type="button"
                                disabled={disabled}
                                onClick={() => handleApplyPreset(key)}
                                className="w-full text-start py-4 flex items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <div className="space-y-0.5">
                                  <div className="text-[15px] font-medium text-[#ededed]">
                                    {title}
                                  </div>
                                  <div className="text-[13px] text-[#a1a1a6]">
                                    {desc}
                                  </div>
                                </div>
                                <span
                                  className={`w-4 h-4 rounded-full border shrink-0 flex items-center justify-center ${
                                    selected
                                      ? "border-[#76b900]"
                                      : "border-white/25"
                                  }`}
                                >
                                  {selected && (
                                    <span className="w-2 h-2 rounded-full bg-[#76b900]" />
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* Frame Multiplier Strip */}
                      <section className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="text-[14px] font-medium text-[#a1a1a6]">
                            {t.multiplierLabel}
                          </h2>
                          <bdi
                            dir="ltr"
                            className="font-mono-data text-[12px] text-[#7e7e85]"
                          >
                            {config.engine}
                          </bdi>
                        </div>
                        <div className="grid grid-cols-6 gap-1.5 p-1 rounded-xl bg-[#1a1a1c] border border-white/[0.08]">
                          {[
                            { val: 0, label: t.gameDefault },
                            { val: 1, label: "2X" },
                            { val: 2, label: "3X" },
                            { val: 3, label: "4X" },
                            { val: 4, label: "5X" },
                            { val: 5, label: "6X" },
                          ].map((opt) => {
                            const disabled = isXess && opt.val > 3;
                            const active =
                              config.maxGeneratedFrames === opt.val;
                            return (
                              <button
                                key={opt.val}
                                type="button"
                                disabled={disabled}
                                onClick={() => {
                                  setConfig({
                                    ...config,
                                    maxGeneratedFrames: opt.val,
                                  });
                                  setActivePreset("custom");
                                }}
                                className={`h-9 rounded-lg text-[14px] font-medium transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                                  active
                                    ? "bg-[#2a2a2e] border border-white/[0.18] text-[#ededed]"
                                    : "text-[#a1a1a6] hover:text-[#ededed]"
                                }`}
                              >
                                <bdi>{opt.label}</bdi>
                              </button>
                            );
                          })}
                        </div>
                      </section>

                      {/* Collapsed Advanced Panel */}
                      <AdvancedPanel
                        t={t}
                        game={selectedGame}
                        analysis={selectedAnalysis}
                        config={config}
                        caps={caps}
                        gpuTier={boot.system.gpuTier}
                        selectedProxy={selectedProxy}
                        allowBackupForeign={allowBackupForeign}
                        busy={busyAction !== null}
                        onSelectProxy={setSelectedProxy}
                        onToggleAllowBackup={setAllowBackupForeign}
                        onSwitchNextProxy={handleSwitchNextProxy}
                        onChangeConfig={(next) => {
                          setConfig(next);
                          setActivePreset("custom");
                        }}
                        onChangeExe={handleChangeExe}
                        onOpenFolder={() =>
                          handleOpenFolderSafe(selectedAnalysis.exeDir)
                        }
                        onInspectLog={handleInspectLog}
                        onRemoveManualGame={handleRemoveManualGame}
                      />
                    </div>

                    {/* Side Action & Summary Rail (quiet neutral styling) */}
                    <aside className="rounded-[11px] bg-[var(--bg-surface)] border border-white/[0.075] p-[18px] space-y-4 lg:sticky lg:top-6">
                      <div className="space-y-2.5">
                        <button
                          type="button"
                          disabled={
                            busyAction !== null ||
                            (!selectedProxy && !selectedAnalysis.installed)
                          }
                          onClick={handlePrimaryAction}
                          className="w-full h-10 rounded-lg bg-[#e2e2e6] hover:bg-white disabled:opacity-45 text-[#121214] font-semibold text-[13.5px] transition-colors cursor-pointer"
                        >
                          {busyAction === "install"
                            ? t.installing
                            : busyAction === "save"
                              ? t.saving
                              : selectedAnalysis.installed
                                ? t.applyConfigAction
                                : t.installAction}
                        </button>

                        {(busyAction === "install" || syncingEngine) &&
                          downloadsByTask["engine"] && (
                            <DownloadProgressBar
                              t={t}
                              progress={downloadsByTask["engine"]}
                              compact
                            />
                          )}

                        {selectedAnalysis.installed && (
                          <button
                            type="button"
                            disabled={busyAction !== null}
                            onClick={handleUninstall}
                            className="w-full h-10 rounded-xl bg-transparent hover:bg-[#e5484d]/12 border border-[#e5484d]/35 text-[14px] font-medium text-[#f29ca0] transition-colors cursor-pointer"
                          >
                            {busyAction === "uninstall"
                              ? t.uninstalling
                              : t.uninstallAction}
                          </button>
                        )}
                      </div>

                      <div className="pt-4 border-t border-white/[0.08] space-y-3 text-[13px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#7e7e85]">
                            {t.summaryProxy}
                          </span>
                          <bdi
                            dir="ltr"
                            className="font-mono-data text-[#ededed]"
                          >
                            {selectedProxy || "—"}
                          </bdi>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#7e7e85]">
                            {t.summaryPackage}
                          </span>
                          <bdi
                            dir="ltr"
                            className="font-mono-data text-[#ededed]"
                          >
                            {activePackage?.version ?? "—"}
                          </bdi>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#7e7e85]">
                            {t.summaryApi}
                          </span>
                          <bdi dir="ltr" className="text-[#a1a1a6]">
                            {selectedAnalysis.graphicsApi === "d3d12"
                              ? "DirectX 12"
                              : selectedAnalysis.graphicsApi === "vulkanOnly"
                                ? "Vulkan"
                                : "Auto"}
                          </bdi>
                        </div>
                        {(config.spoofArchToGame !== "Auto" ||
                          config.spoofArchValue !== "Auto") && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#7e7e85]">
                              {t.summarySpoofArch}
                            </span>
                            <bdi
                              dir="ltr"
                              className="font-mono-data text-[#76b900]"
                            >
                              {config.spoofArchToGame === "0"
                                ? "Off"
                                : config.spoofArchValue}
                            </bdi>
                          </div>
                        )}
                      </div>
                    </aside>
                  </div>
                )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Drag & Drop Overlay */}
      {dragging &&
        !(
          activeSection === "mods" &&
          activeModsGameId &&
          !gameModStatuses[activeModsGameId]?.nexusDirectMatch
        ) && (
        <div className="fixed inset-0 z-50 bg-[#141415]/90 border-2 border-dashed border-[#76b900] m-4 rounded-2xl flex flex-col items-center justify-center gap-2 pointer-events-none">
          <div className="text-[18px] font-semibold text-[#ededed]">
            {activeSection === "mods"
              ? activeModsGameId
                ? t.modsDropOverlayTitle
                : t.modsGridDropOverlayTitle
              : activeSection === "arabic"
                ? t.arabicDropOverlayTitle
                : activeSection === "saves"
                  ? t.savesDropOverlayTitle
                  : t.dropOverlayTitle}
          </div>
          <div className="text-[14px] text-[#a1a1a6]">
            {activeSection === "mods"
              ? activeModsGameId
                ? t.modsDropOverlaySub
                : t.modsGridDropOverlaySub
              : activeSection === "arabic"
                ? t.arabicDropOverlaySub
                : activeSection === "saves"
                  ? t.savesDropOverlaySub
                  : t.dropOverlaySub}
          </div>
        </div>
      )}

      {showWhatsNew && boot?.appVersion && (
        <WhatsNewModal
          t={t}
          lang={lang}
          appVersion={boot.appVersion}
          onDismiss={handleDismissWhatsNew}
        />
      )}

      {!showWhatsNew && sectionNotice && (
        <CatalogUpdatesModal
          title={
            sectionNotice.section === "arabic"
              ? t.sectionNewArabicTitle
              : sectionNotice.section === "saves"
                ? t.sectionNewSavesTitle
                : t.sectionNewModsTitle
          }
          countBadge={`+${sectionNotice.rows.length}`}
          body={t.sectionNewSubtitle}
          rows={sectionNotice.rows}
          dismissLabel={t.sectionNewDismiss}
          closeAriaLabel={t.close}
          onDismiss={() => {
            writeSeenIdSet(sectionNotice.storageKey, sectionNotice.allIds);
            setSectionNotice(null);
          }}
        />
      )}

      {!showWhatsNew && !sectionNotice && communityAnnouncement && (
        <CatalogUpdatesModal
          title={
            (lang === "ar"
              ? communityAnnouncement.titleAr || communityAnnouncement.titleEn
              : communityAnnouncement.titleEn || communityAnnouncement.titleAr) ||
            t.announcementFallbackTitle
          }
          body={
            lang === "ar"
              ? communityAnnouncement.bodyAr || communityAnnouncement.bodyEn
              : communityAnnouncement.bodyEn || communityAnnouncement.bodyAr
          }
          rows={communityAnnouncement.items.map((item) => ({
            title:
              lang === "ar"
                ? item.titleAr || item.titleEn
                : item.titleEn || item.titleAr,
            detail:
              lang === "ar"
                ? item.detailAr || item.detailEn
                : item.detailEn || item.detailAr,
          }))}
          dismissLabel={t.sectionNewDismiss}
          closeAriaLabel={t.close}
          actionLabel={
            lang === "ar"
              ? communityAnnouncement.actionLabelAr ||
                communityAnnouncement.actionLabelEn
              : communityAnnouncement.actionLabelEn ||
                communityAnnouncement.actionLabelAr
          }
          actionUrl={communityAnnouncement.actionUrl}
          onOpenExternal={(url) => {
            api.openExternalUrl(url).catch((e) => pushToast("err", String(e)));
          }}
          onDismiss={() => {
            try {
              window.localStorage.setItem(
                SEEN_ANNOUNCEMENT_ID_KEY,
                communityAnnouncement.id
              );
            } catch {
              // Ignore storage errors
            }
            setCommunityAnnouncement(null);
          }}
        />
      )}

      {showSupport && (
        <SupportModal
          t={t}
          onOpenExternal={(url) => {
            api.openExternalUrl(url).catch((e) => pushToast("err", String(e)));
          }}
          onClose={() => setShowSupport(false)}
        />
      )}

      {logDiag && (
        <LogDrawer
          t={t}
          lang={lang}
          diag={logDiag}
          busy={busyAction !== null}
          onRefresh={handleInspectLog}
          onSwitchNextProxy={async () => {
            setLogDiag(null);
            await handleSwitchNextProxy();
          }}
          onEnableLevel2={handleEnableLevel2}
          onClose={() => setLogDiag(null)}
        />
      )}

      {toast && (
        <div
          dir="auto"
          className={`fixed bottom-5 inset-x-0 mx-auto w-fit max-w-md z-50 px-4 py-2.5 rounded-xl border text-[14px] font-medium shadow-lg ${
            toast.kind === "ok"
              ? "bg-[#1a1a1c] border-[#4cc38a]/45 text-[#8ce0b7]"
              : "bg-[#1a1a1c] border-[#e5484d]/45 text-[#f29ca0]"
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
