import { useMemo, useState } from "react";
import { Check, RefreshCw, Search } from "lucide-react";
import type { Dictionary, Lang } from "../i18n";
import {
  isHybridWarning,
  resolveSteamCoverUrl,
  type ArabicCatalog,
  type ArabicPatchEntry,
  type ArabicPatchManifest,
  type DownloadProgressEvent,
  type GameEntry,
} from "../types";
import { DownloadProgressBar } from "./DownloadProgressBar";
import { NoticeBanner } from "./NoticeBanner";

export interface ArabicDefenderNotice {
  kind: "threat" | "unavailable";
  gameName: string;
  sourceUrl: string | null;
}

export interface ArabicInstallNoteNotice {
  gameName: string;
  message: string;
}

interface ArabicPatchesViewProps {
  t: Dictionary;
  lang: Lang;
  catalog: ArabicCatalog | null;
  loading: boolean;
  games: GameEntry[];
  installedManifests: ArabicPatchManifest[];
  busyPatchKey: string | null;
  downloadProgress?: DownloadProgressEvent | null;
  defenderNotice: ArabicDefenderNotice | null;
  onDismissDefenderNotice: () => void;
  installNote: ArabicInstallNoteNotice | null;
  onDismissInstallNote: () => void;
  onRefresh: () => void;
  onInstallEntry: (entry: ArabicPatchEntry, detectedGameRoot: string | null) => void;
  onRunInstaller: (entry: ArabicPatchEntry, detectedGameRoot: string | null) => void;
  onUninstallPatch: (patchKey: string) => void;
  onInstallLocalPatch: () => void;
  onOpenExternal: (url: string) => void;
}

function isInstallerEntry(entry: ArabicPatchEntry): boolean {
  const kind = (entry.archiveType ?? "").trim().toLowerCase();
  return kind === "installer" || kind === "exe";
}

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export function ArabicPatchesView({
  t,
  lang,
  catalog,
  loading,
  games,
  installedManifests,
  busyPatchKey,
  downloadProgress = null,
  defenderNotice,
  onDismissDefenderNotice,
  installNote,
  onDismissInstallNote,
  onRefresh,
  onInstallEntry,
  onRunInstaller,
  onUninstallPatch,
  onInstallLocalPatch,
  onOpenExternal,
}: ArabicPatchesViewProps) {
  const [query, setQuery] = useState("");
  const [scopeFilter, setScopeFilter] = useState<"all" | "onPc" | "patched">(
    "all"
  );
  const [translatorFilter, setTranslatorFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "zip" | "installer">(
    "all"
  );
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});

  const manifestMap = useMemo(() => {
    const map = new Map<string, ArabicPatchManifest>();
    for (const m of installedManifests) {
      map.set(m.patchKey, m);
    }
    return map;
  }, [installedManifests]);

  const translators = useMemo(() => {
    const counts = new Map<string, number>();
    for (const entry of catalog?.games ?? []) {
      const tr = entry.translator.trim();
      if (tr) counts.set(tr, (counts.get(tr) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name]) => name);
  }, [catalog]);

  const {
    installedEntries,
    catalogOnlyEntries,
    sortedFilteredEntries,
    matchedGameById,
    scopeCounts,
  } = useMemo(() => {
    const allEntries = catalog?.games ?? [];
    const matched = new Map<string, GameEntry>();
    for (const entry of allEntries) {
      let found: GameEntry | undefined;
      if (entry.steamAppId) {
        found = games.find((g) => g.steamAppId === entry.steamAppId);
      }
      if (!found) {
        const target = normalizeName(entry.name);
        if (target) {
          found = games.find((g) => normalizeName(g.name) === target);
        }
      }
      if (found) matched.set(entry.id, found);
    }

    let onPcTotal = 0;
    let patchedTotal = 0;
    for (const entry of allEntries) {
      if (matched.has(entry.id) || manifestMap.has(entry.id)) onPcTotal++;
      if (manifestMap.has(entry.id)) patchedTotal++;
    }

    const q = query.trim().toLowerCase();
    const filtered = allEntries.filter((entry) => {
      if (scopeFilter === "onPc" && !matched.has(entry.id) && !manifestMap.has(entry.id)) {
        return false;
      }
      if (scopeFilter === "patched" && !manifestMap.has(entry.id)) {
        return false;
      }
      if (translatorFilter !== "all" && entry.translator.trim() !== translatorFilter) {
        return false;
      }
      const isInst = isInstallerEntry(entry);
      if (typeFilter === "installer" && !isInst) return false;
      if (typeFilter === "zip" && isInst) return false;

      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.translator.toLowerCase().includes(q)
      );
    });

    const onPc: ArabicPatchEntry[] = [];
    const rest: ArabicPatchEntry[] = [];
    for (const entry of filtered) {
      if (matched.has(entry.id) || manifestMap.has(entry.id)) {
        onPc.push(entry);
      } else {
        rest.push(entry);
      }
    }
    onPc.sort((a, b) => {
      const ai = manifestMap.has(a.id) ? 0 : 1;
      const bi = manifestMap.has(b.id) ? 0 : 1;
      if (ai !== bi) return ai - bi;
      return a.name.localeCompare(b.name);
    });

    return {
      installedEntries: onPc,
      catalogOnlyEntries: rest,
      sortedFilteredEntries: [...onPc, ...rest],
      matchedGameById: matched,
      scopeCounts: {
        all: allEntries.length,
        onPc: onPcTotal,
        patched: patchedTotal,
      },
    };
  }, [
    catalog,
    games,
    manifestMap,
    query,
    scopeFilter,
    translatorFilter,
    typeFilter,
  ]);

  const localOnlyManifests = installedManifests.filter(
    (m) => !(catalog?.games ?? []).some((e) => e.id === m.patchKey)
  );

  const hasActiveFilter =
    Boolean(query.trim()) ||
    scopeFilter !== "all" ||
    translatorFilter !== "all" ||
    typeFilter !== "all";

  const renderEntryCard = (entry: ArabicPatchEntry) => {
    const matchedGame = matchedGameById.get(entry.id) ?? null;
    const installed = manifestMap.get(entry.id);
    const isInstaller = isInstallerEntry(entry);
    const isBusy = busyPatchKey === entry.id;
    const isHybrid = Boolean(
      matchedGame && isHybridWarning(matchedGame.anticheat)
    );
    const rawCoverSrc = resolveSteamCoverUrl(entry.steamAppId, entry.coverUrl);
    const coverSrc = failedCovers[entry.id] ? null : rawCoverSrc;

    return (
      <article
        key={entry.id}
        className="rounded-xl overflow-hidden bg-[var(--bg-surface)] border border-white/[0.075] flex flex-col"
      >
        <div className="relative aspect-[460/215] w-full bg-[#0f0f12] overflow-hidden">
          {coverSrc ? (
            <img
              src={coverSrc}
              alt={entry.name}
              onError={() =>
                setFailedCovers((prev) => ({
                  ...prev,
                  [entry.id]: true,
                }))
              }
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full p-4 flex items-end bg-[#18181b]">
              <span className="text-[17px] font-medium text-[#ededee]/85 line-clamp-2">
                <bdi>{entry.name}</bdi>
              </span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#18181b] to-transparent pointer-events-none" />

          {installed ? (
            <span className="absolute top-2.5 end-2.5 px-2 py-0.5 rounded-md bg-[#0f1813]/88 border border-[#4cc38a]/35 text-[11.5px] font-medium text-[#8be0b6] inline-flex items-center gap-1 backdrop-blur-sm">
              <Check className="w-3 h-3" strokeWidth={2.2} />
              <span>{t.arabicInstalledBadge}</span>
            </span>
          ) : (
            <span className="absolute top-2.5 end-2.5 px-2 py-0.5 rounded-md bg-[#0e0e10]/80 border border-white/[0.1] text-[11px] font-medium text-[#a0a0a7] backdrop-blur-sm">
              {isInstaller ? t.arabicTypeInstaller : t.arabicTypeDirectZip}
            </span>
          )}
        </div>

        <div className="p-3.5 flex-1 flex flex-col justify-between gap-3.5">
          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[15px] font-medium leading-[1.35] text-[#ededee] truncate">
                <bdi>{entry.name}</bdi>
              </h3>
              {entry.version && (
                <bdi
                  dir="ltr"
                  className="font-mono-data text-[11.5px] text-[#6c6c75] shrink-0"
                >
                  v{entry.version}
                </bdi>
              )}
            </div>

            <div className="flex items-center gap-2 text-[12.5px] text-[#9c9ca5] flex-wrap">
              {matchedGame && !installed && (
                <>
                  <span className="inline-flex items-center gap-1.5 text-[#ededee]/85">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                    <span>{t.arabicDetectedOnPc}</span>
                  </span>
                  {(entry.translator || entry.sourceUrl) && (
                    <span className="text-white/15">·</span>
                  )}
                </>
              )}
              {entry.translator && (
                <span className="truncate">
                  <bdi>{entry.translator}</bdi>
                </span>
              )}
              {entry.sourceUrl && (
                <>
                  <span className="text-white/15">·</span>
                  <button
                    type="button"
                    onClick={() => onOpenExternal(entry.sourceUrl!)}
                    className="text-[#9c9ca5] hover:text-[#ededee] underline underline-offset-4 decoration-white/20 hover:decoration-white/50 transition-colors cursor-pointer"
                  >
                    {t.arabicSourceLink}
                  </button>
                </>
              )}
            </div>

            {entry.notes && (
              <p className="text-[12.5px] text-[#71717a] leading-[1.6] line-clamp-2">
                {entry.notes}
              </p>
            )}

            {isHybrid && (
              <p className="text-[12px] text-[#d49b4b] leading-[1.6]">
                {t.hybridWarningShort}
              </p>
            )}
          </div>

          <div className="space-y-2">
            {installed ? (
              <button
                type="button"
                disabled={busyPatchKey !== null}
                onClick={() => onUninstallPatch(entry.id)}
                className="w-full h-9 px-3 rounded-lg bg-transparent hover:bg-[#e5484d]/10 border border-[#e5484d]/30 text-[13px] font-medium text-[#f29ca0] transition-colors cursor-pointer disabled:opacity-45"
              >
                {isBusy ? t.arabicRemoving : t.arabicRemoveAction}
              </button>
            ) : isInstaller ? (
              <button
                type="button"
                disabled={busyPatchKey !== null}
                onClick={() =>
                  onRunInstaller(
                    entry,
                    matchedGame ? matchedGame.rootDir : null
                  )
                }
                className={`w-full h-9 px-3 rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                  matchedGame
                    ? "bg-[#e2e2e6] hover:bg-white text-[#121214] font-semibold"
                    : "bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.08] text-[#ededee]"
                }`}
              >
                {isBusy
                  ? t.arabicRunningInstaller
                  : matchedGame
                    ? t.arabicRunInstallerAction
                    : t.arabicPickFolderAndInstall}
              </button>
            ) : (
              <button
                type="button"
                disabled={busyPatchKey !== null}
                onClick={() =>
                  onInstallEntry(
                    entry,
                    matchedGame ? matchedGame.rootDir : null
                  )
                }
                className={`w-full h-9 px-3 rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-45 ${
                  matchedGame
                    ? "bg-[#e2e2e6] hover:bg-white text-[#121214] font-semibold"
                    : "bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.08] text-[#ededee]"
                }`}
              >
                {isBusy
                  ? t.arabicInstalling
                  : matchedGame
                    ? t.arabicInstallAction
                    : t.arabicPickFolderAndInstall}
              </button>
            )}
            {isBusy && downloadProgress && (
              <DownloadProgressBar t={t} progress={downloadProgress} compact />
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div dir="ltr" className="flex-1 overflow-y-auto">
      <div
        dir={lang === "en" ? "ltr" : "rtl"}
        className="max-w-[1360px] mx-auto px-8 py-7 space-y-5 flex flex-col min-h-full"
      >
        {/* Page Header */}
        <header className="flex items-end justify-between gap-4 flex-wrap pb-5 border-b border-white/[0.075]">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-[23px] font-semibold leading-[1.25] text-[#ededee]">
                {t.arabicPageTitle}
              </h1>
              {scopeCounts.all > 0 && (
                <bdi
                  dir="ltr"
                  className="font-mono-data text-[13px] text-[#6c6c75]"
                >
                  {scopeCounts.all}
                </bdi>
              )}
            </div>
            <p className="text-[13.5px] text-[#9c9ca5] leading-[1.6]">
              {t.arabicPageSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {scopeCounts.all > 0 && (
              <div className="relative w-56">
                <Search
                  className="w-4 h-4 text-[#6c6c75] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                  strokeWidth={1.6}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t.arabicSearchPlaceholder}
                  className="w-full h-9 ps-9 pe-3 rounded-[9px] bg-[var(--bg-surface)] border border-white/[0.075] text-[13.5px] text-[#ededee] placeholder:text-[#6c6c75] focus:border-white/22 transition-colors"
                />
              </div>
            )}

            <button
              type="button"
              disabled={busyPatchKey !== null}
              onClick={onInstallLocalPatch}
              className="h-9 px-3 rounded-[9px] bg-[var(--bg-surface)] hover:bg-[var(--bg-raised)] border border-white/[0.075] text-[13px] font-medium text-[#ededee] transition-colors cursor-pointer disabled:opacity-45"
            >
              {t.arabicInstallLocal}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              title={t.arabicRefresh}
              className="h-9 px-3 rounded-[9px] bg-[var(--bg-surface)] hover:bg-[var(--bg-raised)] border border-white/[0.075] text-[13px] font-medium text-[#ededee] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#9c9ca5] ${loading ? "animate-spin" : ""}`}
                strokeWidth={1.65}
              />
              <span>{t.arabicRefresh}</span>
            </button>
          </div>
        </header>

        {/* Clean 2-Part Filter Bar */}
        {scopeCounts.all > 0 && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="inline-flex items-center gap-0.5 bg-[var(--bg-rail)] border border-white/[0.075] rounded-[10px] p-[3px]">
              {(
                [
                  ["all", t.filterAll, scopeCounts.all],
                  ["onPc", t.arabicFilterOnPc, scopeCounts.onPc],
                  ["patched", t.arabicFilterPatched, scopeCounts.patched],
                ] as const
              ).map(([key, label, count]) => {
                const active = scopeFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setScopeFilter(key)}
                    className={`h-[30px] px-3 rounded-[7px] text-[13px] inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--bg-raised)] text-[#ededee] font-medium border border-white/[0.06]"
                        : "text-[#9c9ca5] hover:text-[#ededee] border border-transparent"
                    }`}
                  >
                    <span>{label}</span>
                    <bdi
                      dir="ltr"
                      className={`font-mono-data text-[11.5px] ${
                        active ? "text-[#b8b8c0]" : "text-[#6c6c75]"
                      }`}
                    >
                      {count}
                    </bdi>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {translators.length > 1 && (
                <label className="inline-flex items-center gap-1.5 h-[34px] px-2.5 rounded-lg bg-[var(--bg-surface)] border border-white/[0.075] text-[12.5px] text-[#9c9ca5]">
                  <span>{t.arabicFilterTranslatorLabel}:</span>
                  <select
                    value={translatorFilter}
                    onChange={(e) => setTranslatorFilter(e.target.value)}
                    className="bg-transparent text-[#ededee] font-medium focus:outline-none cursor-pointer"
                  >
                    <option value="all" className="bg-[#18181b]">
                      {t.filterAll}
                    </option>
                    {translators.map((tr) => (
                      <option key={tr} value={tr} className="bg-[#18181b]">
                        {tr}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="inline-flex items-center gap-1.5 h-[34px] px-2.5 rounded-lg bg-[var(--bg-surface)] border border-white/[0.075] text-[12.5px] text-[#9c9ca5]">
                <span>{t.arabicFilterTypeLabel}:</span>
                <select
                  value={typeFilter}
                  onChange={(e) =>
                    setTypeFilter(e.target.value as "all" | "zip" | "installer")
                  }
                  className="bg-transparent text-[#ededee] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#18181b]">
                    {t.filterAll}
                  </option>
                  <option value="zip" className="bg-[#18181b]">
                    {t.arabicTypeDirectZip}
                  </option>
                  <option value="installer" className="bg-[#18181b]">
                    {t.arabicTypeInstaller}
                  </option>
                </select>
              </label>
            </div>
          </div>
        )}

        {/* Quiet pre-install guidance */}
        <NoticeBanner tone="info" variant="flat" title={t.arabicUsageGuideTitle}>
          {t.arabicUsageGuideBody}
        </NoticeBanner>

        {/* Post-install translator note */}
        {installNote && (
          <NoticeBanner
            tone="ok"
            title={
              <>
                {t.arabicInstallNotesTitle} — <bdi>{installNote.gameName}</bdi>
              </>
            }
            onDismiss={onDismissInstallNote}
            dismissLabel={t.close}
          >
            <span className="whitespace-pre-line">{installNote.message}</span>
          </NoticeBanner>
        )}

        {/* Windows Defender Notice */}
        {defenderNotice && (
          <NoticeBanner
            tone={defenderNotice.kind === "threat" ? "danger" : "warn"}
            title={
              <>
                {defenderNotice.kind === "threat"
                  ? t.arabicDefenderThreatTitle
                  : t.arabicDefenderUnavailableTitle}{" "}
                — <bdi>{defenderNotice.gameName}</bdi>
              </>
            }
            actionLabel={
              defenderNotice.sourceUrl ? t.arabicOpenOfficialSource : undefined
            }
            onAction={
              defenderNotice.sourceUrl
                ? () => onOpenExternal(defenderNotice.sourceUrl!)
                : undefined
            }
            onDismiss={onDismissDefenderNotice}
            dismissLabel={t.close}
          >
            <div className="space-y-1">
              <p>
                {defenderNotice.kind === "threat"
                  ? t.arabicDefenderThreatDesc
                  : t.arabicDefenderUnavailableDesc}
              </p>
              <p className="text-[#71717a]">{t.arabicDefenderHint}</p>
            </div>
          </NoticeBanner>
        )}

        {/* Main Grid */}
        <div className="flex-1 space-y-8 pt-1">
          {loading && !catalog ? (
            <div className="py-16 text-[14px] text-[#9c9ca5]">...</div>
          ) : sortedFilteredEntries.length === 0 ? (
            <div className="py-20 text-center space-y-2 max-w-lg mx-auto">
              <h2 className="text-[17px] font-medium text-[#ededee]">
                {t.arabicEmptyTitle}
              </h2>
              <p className="text-[13.5px] text-[#9c9ca5] leading-[1.7]">
                {t.arabicEmptyDesc}
              </p>
            </div>
          ) : hasActiveFilter || installedEntries.length === 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[18px]">
              {sortedFilteredEntries.map(renderEntryCard)}
            </div>
          ) : (
            <div className="space-y-8">
              <section className="space-y-3.5">
                <div className="flex items-center gap-2">
                  <h2 className="text-[14.5px] font-medium text-[#ededee]">
                    {t.arabicSectionInstalled}
                  </h2>
                  <bdi
                    dir="ltr"
                    className="font-mono-data text-[12px] text-[#6c6c75]"
                  >
                    {installedEntries.length}
                  </bdi>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[18px]">
                  {installedEntries.map(renderEntryCard)}
                </div>
              </section>

              {catalogOnlyEntries.length > 0 && (
                <section className="space-y-3.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[14.5px] font-medium text-[#ededee]">
                      {t.arabicSectionCatalog}
                    </h2>
                    <bdi
                      dir="ltr"
                      className="font-mono-data text-[12px] text-[#6c6c75]"
                    >
                      {catalogOnlyEntries.length}
                    </bdi>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[18px]">
                    {catalogOnlyEntries.map(renderEntryCard)}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Locally installed patches */}
          {localOnlyManifests.length > 0 && (
            <section className="space-y-3 pt-4 border-t border-white/[0.075]">
              <h2 className="text-[14.5px] font-medium text-[#ededee]">
                {t.arabicInstalledLocalTitle}
              </h2>
              <div className="divide-y divide-white/[0.075] border-y border-white/[0.075]">
                {localOnlyManifests.map((m) => (
                  <div
                    key={m.patchKey}
                    className="py-3 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-[14px] font-medium text-[#ededee] truncate">
                        <bdi>{m.gameName}</bdi>
                      </div>
                      <div className="font-mono-data text-[12px] text-[#6c6c75] truncate">
                        {m.installDir}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={busyPatchKey !== null}
                      onClick={() => onUninstallPatch(m.patchKey)}
                      className="h-8 px-3 rounded-lg hover:bg-[#e5484d]/10 disabled:opacity-45 border border-[#e5484d]/30 text-[12px] font-medium text-[#f29ca0] shrink-0 transition-colors cursor-pointer"
                    >
                      {busyPatchKey === m.patchKey
                        ? t.arabicRemoving
                        : t.arabicRemoveAction}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Quiet footer */}
        <footer className="pt-4 border-t border-white/[0.075] flex items-center justify-between gap-4 flex-wrap text-[12.5px] text-[#6c6c75]">
          <p className="leading-[1.65]">{t.arabicFooterNotice}</p>
          {catalog?.updatedAt && (
            <bdi dir="ltr" className="font-mono-data text-[12px] text-[#6c6c75]">
              {catalog.updatedAt}
            </bdi>
          )}
        </footer>
      </div>
    </div>
  );
}
