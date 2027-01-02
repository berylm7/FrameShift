import { useMemo, useState } from "react";
import {
  Check,
  Layers,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Zap,
} from "lucide-react";
import type { Dictionary, Lang } from "../i18n";
import {
  isHybridWarning,
  isOnlineBlocked,
  type ArabicPatchManifest,
  type GameAnalysis,
  type GameArtwork,
  type GameEntry,
  type GameModStatus,
  type GameSource,
  type MfgUnlockerGameStatus,
  type OptiScalerGameStatus,
} from "../types";

interface GameLibraryViewProps {
  t: Dictionary;
  lang: Lang;
  games: GameEntry[];
  artworks: Record<string, GameArtwork>;
  analyses: Record<string, GameAnalysis>;
  optiStatuses: Record<string, OptiScalerGameStatus>;
  mfgStatuses: Record<string, MfgUnlockerGameStatus>;
  swappedGameIds: Record<string, boolean>;
  installedArabic: ArabicPatchManifest[];
  modStatuses: Record<string, GameModStatus>;
  hideBlockedGames: boolean;
  scanning: boolean;
  onOpenGame: (id: string) => void;
  onLaunchGame: (game: GameEntry) => void;
  onScanGames: () => void;
  onAddFolder: () => void;
}

function normalizePathKey(p: string): string {
  return p.replace(/[\\/]+/g, "\\").replace(/\\$/, "").toLowerCase();
}

export function GameLibraryView({
  t,
  lang,
  games,
  artworks,
  analyses,
  optiStatuses,
  mfgStatuses,
  swappedGameIds,
  installedArabic,
  modStatuses,
  hideBlockedGames,
  scanning,
  onOpenGame,
  onLaunchGame,
  onScanGames,
  onAddFolder,
}: GameLibraryViewProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "safe" | "installed">("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | GameSource>("all");
  const [sortBy, setSortBy] = useState<"modified" | "alpha">("modified");

  const arabicRoots = useMemo(() => {
    const set = new Set<string>();
    for (const m of installedArabic) {
      if (m.gameRoot) set.add(normalizePathKey(m.gameRoot));
    }
    return set;
  }, [installedArabic]);

  const isBlocked = (g: GameEntry) =>
    isOnlineBlocked(analyses[g.id]?.anticheat) || isOnlineBlocked(g.anticheat);

  const isHybrid = (g: GameEntry) =>
    !isBlocked(g) &&
    (isHybridWarning(analyses[g.id]?.anticheat) || isHybridWarning(g.anticheat));

  const hasArabic = (g: GameEntry) => arabicRoots.has(normalizePathKey(g.rootDir));

  const getModsCount = (g: GameEntry) =>
    modStatuses[g.id]?.installedMods?.length ?? 0;

  const isGameModified = (g: GameEntry) =>
    Boolean(
      analyses[g.id]?.installed ||
        analyses[g.id]?.hasSwappedDlls ||
        swappedGameIds[g.id] ||
        optiStatuses[g.id]?.installed ||
        mfgStatuses[g.id]?.installed ||
        hasArabic(g) ||
        getModsCount(g) > 0
    );

  const visibleBase = useMemo(
    () => (hideBlockedGames ? games.filter((g) => !isBlocked(g)) : games),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [games, hideBlockedGames, analyses]
  );

  const counts = useMemo(() => {
    let safe = 0;
    let modified = 0;
    for (const g of visibleBase) {
      if (!isBlocked(g)) safe++;
      if (isGameModified(g)) modified++;
    }
    return { all: visibleBase.length, safe, installed: modified };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleBase, analyses, optiStatuses, mfgStatuses, swappedGameIds, arabicRoots, modStatuses]);

  const availableSources = useMemo(() => {
    const present = new Set<GameSource>();
    for (const g of visibleBase) present.add(g.source);
    return Array.from(present);
  }, [visibleBase]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleBase
      .filter((g) => {
        if (q && !g.name.toLowerCase().includes(q)) return false;
        if (sourceFilter !== "all" && g.source !== sourceFilter) return false;
        const blocked = isBlocked(g);
        const modified = isGameModified(g);
        if (filter === "safe") return !blocked;
        if (filter === "installed") return modified;
        return true;
      })
      .sort((a, b) => {
        const ab = isBlocked(a) ? 1 : 0;
        const bb = isBlocked(b) ? 1 : 0;
        if (ab !== bb) return ab - bb;
        if (sortBy === "modified") {
          const am = isGameModified(a) ? 0 : 1;
          const bm = isGameModified(b) ? 0 : 1;
          if (am !== bm) return am - bm;
        }
        return a.name.localeCompare(b.name);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    visibleBase,
    query,
    sourceFilter,
    filter,
    sortBy,
    analyses,
    optiStatuses,
    mfgStatuses,
    swappedGameIds,
    arabicRoots,
    modStatuses,
  ]);

  return (
    <div dir="ltr" className="flex-1 overflow-y-auto">
      <div
        dir={lang === "en" ? "ltr" : "rtl"}
        className="max-w-[1360px] mx-auto px-8 py-7 space-y-5"
      >
        {/* Page Header */}
        <header className="flex items-end justify-between gap-4 flex-wrap pb-5 border-b border-white/[0.075]">
          <div className="space-y-1">
            <h1 className="text-[23px] font-semibold leading-[1.25] text-[#ededee]">
              {t.navLibrary}
            </h1>
            <p className="text-[13.5px] text-[#9c9ca5]">
              {t.libraryPageSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative w-56">
              <Search
                className="w-4 h-4 text-[#6c6c75] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                strokeWidth={1.6}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchGames}
                className="w-full h-9 ps-9 pe-3 rounded-[9px] bg-[var(--bg-surface)] border border-white/[0.075] text-[13.5px] text-[#ededee] placeholder:text-[#6c6c75] focus:border-white/22 transition-colors"
              />
            </div>

            <button
              type="button"
              onClick={onScanGames}
              disabled={scanning}
              title={t.scanGames}
              className="h-9 px-3 rounded-[9px] bg-[var(--bg-surface)] hover:bg-[var(--bg-raised)] border border-white/[0.075] text-[13px] font-medium text-[#ededee] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#9c9ca5] ${scanning ? "animate-spin" : ""}`}
                strokeWidth={1.65}
              />
              <span>{t.scanGames}</span>
            </button>

            <button
              type="button"
              disabled={scanning}
              onClick={onAddFolder}
              className="h-9 px-3.5 rounded-[9px] bg-[#e2e2e6] hover:bg-white disabled:opacity-45 text-[#121214] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>{t.addGame}</span>
            </button>
          </div>
        </header>

        {/* Clean 2-Part Filter Bar */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex items-center gap-0.5 bg-[var(--bg-rail)] border border-white/[0.075] rounded-[10px] p-[3px]">
            {(
              [
                ["all", t.filterAll, counts.all],
                ["safe", t.filterSafe, counts.safe],
                ["installed", t.filterInstalled, counts.installed],
              ] as const
            ).map(([key, label, count]) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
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
            {availableSources.length > 1 && (
              <label className="inline-flex items-center gap-1.5 h-[34px] px-2.5 rounded-lg bg-[var(--bg-surface)] border border-white/[0.075] text-[12.5px] text-[#9c9ca5]">
                <span>{t.filterStoreLabel}:</span>
                <select
                  value={sourceFilter}
                  onChange={(e) =>
                    setSourceFilter(e.target.value as "all" | GameSource)
                  }
                  className="bg-transparent text-[#ededee] font-medium focus:outline-none cursor-pointer"
                >
                  <option value="all" className="bg-[#18181b]">
                    {t.filterAll}
                  </option>
                  {availableSources.map((src) => (
                    <option key={src} value={src} className="bg-[#18181b]">
                      {t.sourceLabels[src] ?? src}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="inline-flex items-center gap-1.5 h-[34px] px-2.5 rounded-lg bg-[var(--bg-surface)] border border-white/[0.075] text-[12.5px] text-[#9c9ca5]">
              <span>{t.filterSortLabel}:</span>
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as "modified" | "alpha")
                }
                className="bg-transparent text-[#ededee] font-medium focus:outline-none cursor-pointer"
              >
                <option value="modified" className="bg-[#18181b]">
                  {t.sortModifiedFirst}
                </option>
                <option value="alpha" className="bg-[#18181b]">
                  {t.sortAlphabetical}
                </option>
              </select>
            </label>
          </div>
        </div>

        {/* Cover-Art Game Grid with Quiet Technical Status Badges */}
        {filtered.length === 0 ? (
          <div className="py-24 text-center space-y-2">
            <p className="text-[17px] font-medium text-[#ededee]">
              {t.emptyLibraryTitle}
            </p>
            <p className="text-[13.5px] text-[#9c9ca5] max-w-md mx-auto leading-[1.7]">
              {t.emptyLibraryHint}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[18px]">
            {filtered.map((game) => {
              const art = artworks[game.id];
              const blocked = isBlocked(game);
              const hybrid = isHybrid(game);
              const an = analyses[game.id];
              const opti = optiStatuses[game.id];
              const mfg = mfgStatuses[game.id];
              const swapped = Boolean(
                an?.hasSwappedDlls || swappedGameIds[game.id]
              );
              const arabicOn = hasArabic(game);
              const modsCount = getModsCount(game);
              const fgOn = Boolean(an?.installed);
              const fgMult = an?.currentIni?.maxGeneratedFrames
                ? `${an.currentIni.maxGeneratedFrames + 1}X`
                : "FG";

              const hasAnyBadge =
                blocked ||
                Boolean(mfg?.installed) ||
                fgOn ||
                Boolean(opti?.installed) ||
                swapped ||
                arabicOn ||
                modsCount > 0 ||
                hybrid;

              return (
                <article
                  key={game.id}
                  onClick={() => onOpenGame(game.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onOpenGame(game.id);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  className={`group text-start rounded-xl overflow-hidden bg-[var(--bg-surface)] border border-white/[0.075] hover:border-white/[0.2] hover:bg-[#1d1d21] transition-colors cursor-pointer focus-visible:outline-2 flex flex-col ${
                    blocked ? "opacity-75" : ""
                  }`}
                >
                  {/* 460:215 Steam header aspect */}
                  <div className="relative aspect-[460/215] w-full bg-[#0f0f12] overflow-hidden">
                    {art?.coverDataUri ? (
                      <img
                        src={art.coverDataUri}
                        alt={game.name}
                        className={`w-full h-full object-cover ${
                          blocked ? "grayscale-[55%] opacity-75" : ""
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full p-5 flex flex-col justify-end bg-[#18181b]">
                        <span className="text-[18px] font-medium text-[#ededee]/80 line-clamp-2 leading-[1.3]">
                          <bdi>{game.name}</bdi>
                        </span>
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#18181b] via-[#18181b]/30 to-transparent pointer-events-none" />

                    {/* Store tag on top-start */}
                    <span className="absolute top-2.5 start-2.5 px-2 py-0.5 rounded-md bg-[#0e0e10]/80 border border-white/[0.1] font-mono-data text-[11px] text-[#ededee]/85 backdrop-blur-sm">
                      {t.sourceLabels[game.source] ?? game.source}
                    </span>

                    {/* Quiet quick-launch on hover (safe games only) */}
                    {!blocked && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onLaunchGame(game);
                        }}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute top-2.5 end-2.5 h-7 px-2.5 rounded-md bg-[#e2e2e6] hover:bg-white text-[#121214] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer shadow-md"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>{t.launchShort}</span>
                      </button>
                    )}
                  </div>

                  {/* Card body */}
                  <div className="px-3.5 py-3 flex-1 flex flex-col justify-between gap-2.5">
                    <h3 className="text-[15px] font-medium text-[#ededee] truncate">
                      <bdi>{game.name}</bdi>
                    </h3>

                    <div className="flex items-center flex-wrap gap-1.5">
                      {blocked ? (
                        <span className="h-[23px] px-2 rounded-md border border-[#d49b4b]/30 bg-[#d49b4b]/10 text-[#ecc078] text-[11.5px] font-medium inline-flex items-center gap-1">
                          <Lock className="w-3 h-3" strokeWidth={1.8} />
                          <span>{t.blockedBadge}</span>
                        </span>
                      ) : (
                        <>
                          {mfg?.installed && (
                            <span className="h-[23px] px-2 rounded-md border border-[#6ea81d]/35 bg-[#6ea81d]/12 text-[#b8df78] text-[11.5px] font-medium inline-flex items-center gap-1">
                              <Zap className="w-3 h-3" strokeWidth={1.9} />
                              <bdi dir="ltr" className="font-mono-data">
                                MFG
                              </bdi>
                            </span>
                          )}
                          {fgOn && (
                            <span className="h-[23px] px-2 rounded-md border border-[#6ea81d]/35 bg-[#6ea81d]/12 text-[#b8df78] text-[11.5px] font-medium inline-flex items-center gap-1">
                              <Zap className="w-3 h-3" strokeWidth={1.9} />
                              <bdi dir="ltr" className="font-mono-data">
                                FG {fgMult}
                              </bdi>
                            </span>
                          )}
                          {opti?.installed && (
                            <span className="h-[23px] px-2 rounded-md border border-[#8ca4c8]/30 bg-[#8ca4c8]/10 text-[#b6cbe6] text-[11.5px] font-medium inline-flex items-center gap-1">
                              <SlidersHorizontal
                                className="w-3 h-3"
                                strokeWidth={1.8}
                              />
                              <bdi dir="ltr" className="font-mono-data">
                                OptiScaler
                              </bdi>
                            </span>
                          )}
                          {swapped && (
                            <span className="h-[23px] px-2 rounded-md border border-[#8ca4c8]/30 bg-[#8ca4c8]/10 text-[#b6cbe6] text-[11.5px] font-medium inline-flex items-center gap-1">
                              <bdi dir="ltr" className="font-mono-data">
                                DLSS
                              </bdi>
                            </span>
                          )}
                          {arabicOn && (
                            <span className="h-[23px] px-2 rounded-md border border-[#4cc38a]/30 bg-[#4cc38a]/10 text-[#8be0b6] text-[11.5px] font-medium inline-flex items-center gap-1">
                              <Check className="w-3 h-3" strokeWidth={2.2} />
                              <span>{t.badgeArabicShort}</span>
                            </span>
                          )}
                          {modsCount > 0 && (
                            <span className="h-[23px] px-2 rounded-md border border-white/[0.08] bg-white/[0.035] text-[#9c9ca5] text-[11.5px] font-medium inline-flex items-center gap-1">
                              <Layers className="w-3 h-3" strokeWidth={1.7} />
                              <span>
                                {t.navMods} ({modsCount})
                              </span>
                            </span>
                          )}
                          {hybrid && (
                            <span className="h-[23px] px-2 rounded-md border border-[#d49b4b]/25 bg-[#d49b4b]/8 text-[#e0b878] text-[11.5px] font-medium inline-flex items-center">
                              {t.hybridBadge}
                            </span>
                          )}
                          {!hasAnyBadge && (
                            <span className="h-[23px] px-2 rounded-md border border-white/[0.07] text-[#6c6c75] text-[11.5px] inline-flex items-center">
                              {t.stockReadyBadge}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
