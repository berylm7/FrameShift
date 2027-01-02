import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  Cpu,
  FolderCog,
  HardDrive,
  Palette,
  Plus,
  RefreshCw,
} from "lucide-react";
import type { Dictionary, Lang } from "../i18n";
import type {
  AppUpdateInfo,
  PackageInfo,
  StorageInfo,
  SystemReadiness,
  UiAccent,
  UiPreferences,
} from "../types";
import { ToggleSwitch } from "./ToggleSwitch";

export type SettingsTabKey =
  | "general"
  | "library"
  | "system"
  | "storage"
  | "updates";

interface SettingsViewProps {
  t: Dictionary;
  lang: Lang;
  initialTab?: SettingsTabKey;
  prefs: UiPreferences;
  system: SystemReadiness;
  appVersion: string;
  appUpdate: AppUpdateInfo | null;
  checkingUpdate: boolean;
  updatingApp: boolean;
  activePackage: PackageInfo | null;
  optiscalerVersion: string | null;
  arabicCount: number;
  customScanDirs: string[];
  scanning: boolean;
  storageInfo: StorageInfo | null;
  clearingCache: boolean;
  restoringAll: boolean;
  modifiedGamesCount: number;
  syncingAll: boolean;
  onChangePrefs: (patch: Partial<UiPreferences>) => void;
  onSetLang: (next: Lang) => void;
  onAddCustomScanDir: () => void;
  onRemoveCustomScanDir: (dir: string) => void;
  onScanGames: () => void;
  onOpenHagsSettings: () => void;
  onSyncEnginesAndCatalogs: () => void;
  onOpenDataFolder: (path: string) => void;
  onClearCache: () => void;
  onRefreshStorage: () => void;
  onRestoreAll: () => void;
  onCheckAppUpdate: () => void;
  onInstallAppUpdate: () => void;
  onOpenWhatsNew: () => void;
  onOpenExternal: (url: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

export function SettingsView({
  t,
  lang,
  initialTab = "general",
  prefs,
  system,
  appVersion,
  appUpdate,
  checkingUpdate,
  updatingApp,
  activePackage,
  optiscalerVersion,
  arabicCount,
  customScanDirs,
  scanning,
  storageInfo,
  clearingCache,
  restoringAll,
  modifiedGamesCount,
  syncingAll,
  onChangePrefs,
  onSetLang,
  onAddCustomScanDir,
  onRemoveCustomScanDir,
  onScanGames,
  onOpenHagsSettings,
  onSyncEnginesAndCatalogs,
  onOpenDataFolder,
  onClearCache,
  onRefreshStorage,
  onRestoreAll,
  onCheckAppUpdate,
  onInstallAppUpdate,
  onOpenWhatsNew,
  onOpenExternal,
}: SettingsViewProps) {
  const [tab, setTab] = useState<SettingsTabKey>(initialTab);
  const [confirmRestore, setConfirmRestore] = useState(false);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab === "storage" || tab === "system") {
      onRefreshStorage();
    }
  }, [tab, onRefreshStorage]);

  const gpuAutoLabel =
    system.gpuFamily === "nvidiaRtx" ||
    system.gpuFamily === "nvidiaGtx16" ||
    system.gpuFamily === "nvidiaGtx"
      ? "NVIDIA"
      : system.gpuFamily.startsWith("amd")
        ? "AMD"
        : system.gpuFamily === "intelArc"
          ? "Intel"
          : "Auto";

  const totalStorage =
    (storageInfo?.backupsBytes ?? 0) + (storageInfo?.cacheBytes ?? 0);
  const backupPct =
    totalStorage > 0
      ? Math.round(((storageInfo?.backupsBytes ?? 0) / totalStorage) * 100)
      : 0;
  const cachePct = totalStorage > 0 ? Math.max(0, 100 - backupPct) : 0;

  const subNav: Array<{
    key: SettingsTabKey;
    label: string;
    icon: typeof Palette;
  }> = [
    { key: "general", label: t.settingsTabGeneral, icon: Palette },
    { key: "library", label: t.settingsTabLibrary, icon: FolderCog },
    { key: "system", label: t.settingsTabSystem, icon: Cpu },
    { key: "storage", label: t.settingsTabStorage, icon: HardDrive },
    { key: "updates", label: t.settingsTabUpdates, icon: ArrowDownToLine },
  ];

  const accentSwatches: Array<{ key: Exclude<UiAccent, "auto">; color: string }> = [
    { key: "green", color: "#6ea81d" },
    { key: "red", color: "#d9534f" },
    { key: "blue", color: "#3b82f6" },
    { key: "neutral", color: "#d4d4d8" },
  ];

  return (
    <div dir="ltr" className="flex-1 overflow-y-auto">
      <div
        dir={lang === "en" ? "ltr" : "rtl"}
        className="max-w-[1160px] mx-auto px-9 py-7 space-y-6"
      >
        <header className="pb-5 border-b border-white/[0.075] space-y-1">
          <h1 className="text-[23px] font-semibold text-[#ededee] leading-[1.3]">
            {t.settingsPageTitle}
          </h1>
          <p className="text-[13.5px] text-[#9c9ca5]">
            {t.settingsPageSubtitle}
          </p>
        </header>

        <div className="flex flex-col md:flex-row gap-7 items-start">
          {/* Inner Settings Sub-Navigation */}
          <nav className="w-full md:w-[216px] shrink-0 flex md:flex-col gap-1 overflow-x-auto">
            {subNav.map(({ key, label, icon: Icon }) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`h-[38px] px-3 rounded-[9px] flex items-center gap-2.5 text-[13.5px] border transition-colors cursor-pointer shrink-0 ${
                    active
                      ? "bg-[var(--bg-surface)] border-white/[0.14] text-[#ededee] font-medium"
                      : "border-transparent text-[#9c9ca5] hover:text-[#ededee] hover:bg-white/[0.03]"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? "text-[var(--accent)]" : "text-[#8e8e98]"
                    }`}
                    strokeWidth={1.65}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Settings Content Pane */}
          <div className="flex-1 min-w-0 max-w-[760px] space-y-5 w-full">
            {tab === "general" && (
              <section className="rounded-xl bg-[var(--bg-surface)] border border-white/[0.075] overflow-hidden">
                <div className="px-[18px] py-3.5 border-b border-white/[0.075] flex items-center justify-between gap-4">
                  <h2 className="text-[14.5px] font-semibold text-[#ededee]">
                    {t.settingsTabGeneral}
                  </h2>
                  <span className="text-[12px] text-[#71717a]">
                    {t.settingsAutoSaved}
                  </span>
                </div>

                <div className="divide-y divide-white/[0.075]">
                  {/* Language */}
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-5 flex-wrap">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsLangLabel}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.settingsLangDesc}
                      </div>
                    </div>
                    <div className="inline-flex bg-[var(--bg-rail)] border border-white/[0.075] rounded-lg p-0.5 gap-0.5">
                      {(
                        [
                          ["ar", "العربية"],
                          ["en", "English"],
                        ] as const
                      ).map(([code, label]) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => onSetLang(code)}
                          className={`h-7 px-3 rounded-md text-[12.5px] transition-colors cursor-pointer ${
                            lang === code
                              ? "bg-[var(--bg-raised)] text-[#ededee] font-medium"
                              : "text-[#9c9ca5] hover:text-[#ededee]"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Dark Shade */}
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-5 flex-wrap">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsThemeLabel}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.settingsThemeDesc}
                      </div>
                    </div>
                    <div className="inline-flex bg-[var(--bg-rail)] border border-white/[0.075] rounded-lg p-0.5 gap-0.5">
                      {(
                        [
                          ["charcoal", t.settingsThemeCharcoal],
                          ["oled", t.settingsThemeOled],
                        ] as const
                      ).map(([code, label]) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => onChangePrefs({ theme: code })}
                          className={`h-7 px-3 rounded-md text-[12.5px] transition-colors cursor-pointer ${
                            prefs.theme === code
                              ? "bg-[var(--bg-raised)] text-[#ededee] font-medium"
                              : "text-[#9c9ca5] hover:text-[#ededee]"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Accent Color */}
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-5 flex-wrap">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsAccentLabel}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.settingsAccentDesc}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => onChangePrefs({ accent: "auto" })}
                        className={`h-7 px-2.5 rounded-lg text-[12px] font-medium border transition-colors cursor-pointer ${
                          prefs.accent === "auto"
                            ? "bg-white/[0.08] border-white/[0.24] text-[#ededee]"
                            : "bg-[var(--bg-rail)] border-white/[0.075] text-[#9c9ca5] hover:text-[#ededee]"
                        }`}
                      >
                        {t.settingsAccentAuto} · {gpuAutoLabel}
                      </button>
                      {accentSwatches.map((s) => {
                        const active = prefs.accent === s.key;
                        return (
                          <button
                            key={s.key}
                            type="button"
                            aria-label={s.key}
                            onClick={() => onChangePrefs({ accent: s.key })}
                            style={{ backgroundColor: s.color }}
                            className={`w-5 h-5 rounded-full transition-transform cursor-pointer ${
                              active
                                ? "ring-2 ring-offset-2 ring-offset-[#18181b] ring-[#ededee]"
                                : "opacity-80 hover:opacity-100"
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Default Startup Section */}
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-5 flex-wrap">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsDefaultSectionLabel}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.settingsDefaultSectionDesc}
                      </div>
                    </div>
                    <div className="inline-flex bg-[var(--bg-rail)] border border-white/[0.075] rounded-lg p-0.5 gap-0.5 flex-wrap">
                      {(
                        [
                          ["library", t.navLibrary],
                          ["arabic", t.navArabic],
                          ["mods", t.navMods],
                          ["saves", t.navSaves],
                        ] as const
                      ).map(([code, label]) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() =>
                            onChangePrefs({ defaultSection: code })
                          }
                          className={`h-7 px-2.5 rounded-md text-[12px] transition-colors cursor-pointer ${
                            prefs.defaultSection === code
                              ? "bg-[var(--bg-raised)] text-[#ededee] font-medium"
                              : "text-[#9c9ca5] hover:text-[#ededee]"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Catalog Update Notifications */}
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-5">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsCatalogNotifyLabel}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.settingsCatalogNotifyDesc}
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={prefs.showCatalogUpdates}
                      onChange={(v) =>
                        onChangePrefs({ showCatalogUpdates: v })
                      }
                      ariaLabel={t.settingsCatalogNotifyLabel}
                    />
                  </div>
                </div>
              </section>
            )}

            {tab === "library" && (
              <section className="rounded-xl bg-[var(--bg-surface)] border border-white/[0.075] overflow-hidden">
                <div className="px-[18px] py-3.5 border-b border-white/[0.075] flex items-center justify-between gap-4 flex-wrap">
                  <h2 className="text-[14.5px] font-semibold text-[#ededee]">
                    {t.settingsLibraryHeading}
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={scanning}
                      onClick={onScanGames}
                      className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] font-medium text-[#ededee] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${scanning ? "animate-spin" : ""}`}
                        strokeWidth={1.65}
                      />
                      <span>{t.scanGames}</span>
                    </button>
                    <button
                      type="button"
                      onClick={onAddCustomScanDir}
                      className="h-8 px-3 rounded-lg bg-[#e2e2e6] hover:bg-white text-[#121214] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>{t.addScanFolder}</span>
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-white/[0.075]">
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-5">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsHideBlockedLabel}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.settingsHideBlockedDesc}
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={prefs.hideBlockedGames}
                      onChange={(v) => onChangePrefs({ hideBlockedGames: v })}
                      ariaLabel={t.settingsHideBlockedLabel}
                    />
                  </div>

                  {/* Custom Scan Folders List */}
                  <div className="px-[18px] py-4 space-y-2.5">
                    <div className="text-[13px] font-medium text-[#9c9ca5]">
                      {t.customScanDirsTitle}
                    </div>
                    {customScanDirs.length === 0 ? (
                      <p className="text-[12.5px] text-[#71717a]">
                        {t.noCustomScanDirs}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {customScanDirs.map((dir) => (
                          <div
                            key={dir}
                            className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-[var(--bg-rail)] border border-white/[0.075]"
                          >
                            <bdi
                              dir="ltr"
                              className="font-mono-data text-[12.5px] text-[#c4c4cc] truncate"
                            >
                              {dir}
                            </bdi>
                            <button
                              type="button"
                              onClick={() => onRemoveCustomScanDir(dir)}
                              className="text-[12px] text-[#9c9ca5] hover:text-[#f29ca0] px-2 py-0.5 rounded-md border border-white/[0.08] hover:border-[#e5484d]/35 transition-colors cursor-pointer shrink-0"
                            >
                              {t.removeFolderShort}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {tab === "system" && (
              <section className="rounded-xl bg-[var(--bg-surface)] border border-white/[0.075] overflow-hidden">
                <div className="px-[18px] py-3.5 border-b border-white/[0.075] flex items-center justify-between gap-4 flex-wrap">
                  <h2 className="text-[14.5px] font-semibold text-[#ededee]">
                    {t.settingsTabSystem}
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenHagsSettings}
                    className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] font-medium text-[#ededee] cursor-pointer"
                  >
                    {t.hagsFixButton}
                  </button>
                </div>

                {/* 4-column diagnostics strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-white/[0.075]">
                  <div className="px-4 py-3.5 border-e border-b sm:border-b-0 border-white/[0.075]">
                    <div className="text-[11.5px] text-[#71717a]">
                      {t.settingsDiagGpu}
                    </div>
                    <bdi
                      dir="ltr"
                      className="font-mono-data text-[13px] font-medium text-[#ededee] block mt-1 truncate"
                      title={system.gpuName}
                    >
                      {system.gpuName.replace(/^NVIDIA GeForce\s+/i, "")}
                    </bdi>
                  </div>

                  <div className="px-4 py-3.5 sm:border-e border-b sm:border-b-0 border-white/[0.075]">
                    <div className="text-[11.5px] text-[#71717a]">
                      {t.driver}
                    </div>
                    <div className="mt-1 flex items-center gap-2">
                      <bdi
                        dir="ltr"
                        className="font-mono-data text-[13px] font-medium text-[#ededee]"
                      >
                        {system.driverVersion
                          ? system.driverVersion.toFixed(2)
                          : "—"}
                      </bdi>
                      {system.driverVersion && (
                        <span
                          className={`text-[11px] ${
                            system.driverMeetsFloor
                              ? "text-[#4cc38a]"
                              : "text-[#d49b4b]"
                          }`}
                        >
                          {system.driverMeetsFloor
                            ? t.settingsSupported
                            : t.settingsUpdateDriver}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="px-4 py-3.5 border-e border-white/[0.075]">
                    <div className="text-[11.5px] text-[#71717a]">
                      {t.settingsDiagHags}
                    </div>
                    <div
                      className={`text-[13px] font-medium mt-1 ${
                        system.hags === "enabled"
                          ? "text-[#4cc38a]"
                          : "text-[#d49b4b]"
                      }`}
                    >
                      {system.hags === "enabled"
                        ? t.hagsOn
                        : system.hags === "disabled"
                          ? t.hagsOff
                          : t.hagsUnknown}
                    </div>
                  </div>

                  <div className="px-4 py-3.5">
                    <div className="text-[11.5px] text-[#71717a]">
                      Windows Defender
                    </div>
                    <div
                      className={`text-[13px] font-medium mt-1 ${
                        storageInfo?.defenderAvailable !== false
                          ? "text-[#4cc38a]"
                          : "text-[#d49b4b]"
                      }`}
                    >
                      {storageInfo?.defenderAvailable === false
                        ? t.settingsDefenderMissing
                        : t.systemReady}
                    </div>
                  </div>
                </div>

                {/* Engines & Catalogs row */}
                <div className="px-[18px] py-3.5 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <div className="text-[14px] font-medium text-[#ededee]">
                      {t.settingsEnginesRowTitle}
                    </div>
                    <div className="text-[12.5px] text-[#71717a] mt-0.5 flex items-center gap-2 flex-wrap">
                      <bdi dir="ltr" className="font-mono-data">
                        dlssg_for_sm86 {activePackage?.version ?? "Auto"}
                      </bdi>
                      <span>·</span>
                      <bdi dir="ltr" className="font-mono-data">
                        OptiScaler {optiscalerVersion ? `v${optiscalerVersion}` : "Auto"}
                      </bdi>
                      {arabicCount > 0 && (
                        <>
                          <span>·</span>
                          <span>
                            {t.navArabic}:{" "}
                            <bdi dir="ltr" className="font-mono-data">
                              {arabicCount}
                            </bdi>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={syncingAll}
                    onClick={onSyncEnginesAndCatalogs}
                    className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] font-medium text-[#ededee] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-45"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncingAll ? "animate-spin" : ""}`}
                      strokeWidth={1.65}
                    />
                    <span>{t.settingsSyncEnginesBtn}</span>
                  </button>
                </div>
              </section>
            )}

            {tab === "storage" && (
              <section className="rounded-xl bg-[var(--bg-surface)] border border-white/[0.075] overflow-hidden">
                <div className="px-[18px] py-3.5 border-b border-white/[0.075] flex items-center justify-between gap-4">
                  <h2 className="text-[14.5px] font-semibold text-[#ededee]">
                    {t.settingsTabStorage}
                  </h2>
                  <bdi
                    dir="ltr"
                    className="font-mono-data text-[12px] text-[#71717a]"
                  >
                    {formatBytes(totalStorage)}
                  </bdi>
                </div>

                {/* Usage Bar */}
                <div className="px-[18px] pt-3.5 pb-3.5 border-b border-white/[0.075] space-y-2.5">
                  <div className="h-1.5 rounded-full bg-[var(--bg-rail)] overflow-hidden flex">
                    {backupPct > 0 && (
                      <div
                        style={{ width: `${backupPct}%` }}
                        className="bg-[var(--accent)] h-full"
                      />
                    )}
                    {cachePct > 0 && (
                      <div
                        style={{ width: `${cachePct}%` }}
                        className="bg-[#7b8fa8] h-full"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-5 text-[12px] text-[#9c9ca5] flex-wrap">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                      <span>
                        {t.settingsStorageBackups} (
                        <bdi dir="ltr" className="font-mono-data">
                          {formatBytes(storageInfo?.backupsBytes ?? 0)}
                        </bdi>
                        )
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#7b8fa8]" />
                      <span>
                        {t.settingsStorageCache} (
                        <bdi dir="ltr" className="font-mono-data">
                          {formatBytes(storageInfo?.cacheBytes ?? 0)}
                        </bdi>
                        )
                      </span>
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-white/[0.075]">
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-4 flex-wrap">
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsDataFolderTitle}
                      </div>
                      <bdi
                        dir="ltr"
                        className="font-mono-data text-[12px] text-[#71717a] block mt-0.5 truncate"
                      >
                        {storageInfo?.dataDir ?? "%LOCALAPPDATA%\\DlssgSm86Manager"}
                      </bdi>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!storageInfo?.dataDir}
                        onClick={() =>
                          storageInfo?.dataDir &&
                          onOpenDataFolder(storageInfo.dataDir)
                        }
                        className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] font-medium text-[#ededee] cursor-pointer disabled:opacity-45"
                      >
                        {t.openFolder}
                      </button>
                      <button
                        type="button"
                        disabled={
                          clearingCache || (storageInfo?.cacheBytes ?? 0) === 0
                        }
                        onClick={onClearCache}
                        className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] font-medium text-[#ededee] cursor-pointer disabled:opacity-45"
                      >
                        {clearingCache
                          ? t.settingsClearingCache
                          : t.settingsClearCacheBtn}
                      </button>
                    </div>
                  </div>

                  {/* Restore All Modified Games */}
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.restoreAllGames}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.restoreAllConfirmDesc}
                      </div>
                    </div>
                    {!confirmRestore ? (
                      <button
                        type="button"
                        disabled={restoringAll || modifiedGamesCount === 0}
                        onClick={() => setConfirmRestore(true)}
                        className="h-8 px-3 rounded-lg bg-transparent hover:bg-[#e5484d]/10 border border-[#e5484d]/32 text-[12.5px] font-medium text-[#f29ca0] cursor-pointer disabled:opacity-40 shrink-0"
                      >
                        {restoringAll
                          ? t.restoringAllGames
                          : `${t.restoreAllGames} (${modifiedGamesCount})`}
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmRestore(false)}
                          className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] border border-white/[0.09] text-[12.5px] text-[#ededee] cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="button"
                          disabled={restoringAll}
                          onClick={() => {
                            setConfirmRestore(false);
                            onRestoreAll();
                          }}
                          className="h-8 px-3 rounded-lg bg-[#e5484d] hover:bg-[#eb5a5e] text-white text-[12.5px] font-medium cursor-pointer"
                        >
                          {t.confirm}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {tab === "updates" && (
              <section className="rounded-xl bg-[var(--bg-surface)] border border-white/[0.075] overflow-hidden">
                <div className="px-[18px] py-3.5 border-b border-white/[0.075] flex items-center justify-between gap-4">
                  <h2 className="text-[14.5px] font-semibold text-[#ededee]">
                    {t.settingsTabUpdates}
                  </h2>
                  <bdi
                    dir="ltr"
                    className="font-mono-data text-[12px] text-[#71717a]"
                  >
                    EzzFrame v{appVersion}
                  </bdi>
                </div>

                <div className="divide-y divide-white/[0.075]">
                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsAppUpdateTitle}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {appUpdate?.available && appUpdate.latestVersion
                          ? `${t.appUpdateAvailable} (v${appUpdate.latestVersion})`
                          : t.settingsAppUpToDate}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={onOpenWhatsNew}
                        className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] font-medium text-[#ededee] cursor-pointer"
                      >
                        {t.settingsChangelogBtn}
                      </button>
                      <button
                        type="button"
                        disabled={checkingUpdate || updatingApp}
                        onClick={
                          appUpdate?.available
                            ? onInstallAppUpdate
                            : onCheckAppUpdate
                        }
                        className="h-8 px-3.5 rounded-lg bg-[#e2e2e6] hover:bg-white text-[#121214] text-[12.5px] font-semibold cursor-pointer disabled:opacity-45"
                      >
                        {checkingUpdate
                          ? t.checkingUpdatesButton
                          : updatingApp
                            ? t.appUpdating
                            : appUpdate?.available
                              ? t.appUpdateNow
                              : t.checkUpdatesButton}
                      </button>
                    </div>
                  </div>

                  <div className="px-[18px] py-3.5 flex items-center justify-between gap-4 flex-wrap">
                    <div>
                      <div className="text-[14px] font-medium text-[#ededee]">
                        {t.settingsOpenSourceTitle}
                      </div>
                      <div className="text-[12.5px] text-[#71717a] mt-0.5">
                        {t.settingsOpenSourceDesc}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onOpenExternal("https://github.com/berylm7/EzzFrame")
                        }
                        className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] text-[#ededee] cursor-pointer"
                      >
                        GitHub
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenExternal(
                            "https://github.com/berylm7/EzzFrame/blob/main/SECURITY.md"
                          )
                        }
                        className="h-8 px-3 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.09] text-[12.5px] text-[#ededee] cursor-pointer"
                      >
                        {t.settingsSecurityLink}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
