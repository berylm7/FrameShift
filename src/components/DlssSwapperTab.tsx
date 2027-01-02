import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { Dictionary } from "../i18n";
import type {
  DlssManifestSummary,
  DlssPresetOverride,
  DlssPresetStatus,
  DownloadProgressEvent,
  GameSwappableDll,
  ManifestDllRecord,
  SwappableDllKind,
} from "../types";
import { DownloadProgressBar } from "./DownloadProgressBar";

interface DlssSwapperTabProps {
  t: Dictionary;
  gameRoot?: string;
  dlls: GameSwappableDll[];
  manifest: DlssManifestSummary | null;
  loadingManifest: boolean;
  busyDllOp: {
    kind: SwappableDllKind;
    path: string;
    op: "swap" | "restore";
  } | null;
  downloadsByTask: Record<string, DownloadProgressEvent>;
  dlssPreset: DlssPresetStatus | null;
  savingPreset: boolean;
  onRefreshManifest: () => void;
  onSwap: (targetPath: string, record: ManifestDllRecord) => void;
  onRestore: (kind: SwappableDllKind, targetPath: string) => void;
  onChangeDlssPreset: (preset: DlssPresetOverride) => void;
}

function recordsForKind(
  manifest: DlssManifestSummary | null,
  kind: SwappableDllKind
): ManifestDllRecord[] {
  if (!manifest) return [];
  switch (kind) {
    case "dlss":
      return manifest.dlss;
    case "dlssG":
      return manifest.dlssG;
    case "dlssD":
      return manifest.dlssD;
    case "xess":
      return manifest.xess;
    case "fsr31Dx12":
      return manifest.fsr31Dx12;
  }
}

function formatRelativeDllPath(dllPath: string, gameRoot?: string): string {
  const normDll = dllPath.replace(/\//g, "\\");
  if (gameRoot) {
    const normRoot = gameRoot.replace(/\//g, "\\").replace(/\\+$/, "");
    if (normDll.toLowerCase().startsWith(normRoot.toLowerCase() + "\\")) {
      return normDll.slice(normRoot.length + 1);
    }
  }
  const parts = normDll.split("\\").filter(Boolean);
  return parts.length > 3 ? parts.slice(-3).join("\\") : normDll;
}

export function DlssSwapperTab({
  t,
  gameRoot,
  dlls,
  manifest,
  loadingManifest,
  busyDllOp,
  downloadsByTask,
  dlssPreset,
  savingPreset,
  onRefreshManifest,
  onSwap,
  onRestore,
  onChangeDlssPreset,
}: DlssSwapperTabProps) {
  const [selectedByPath, setSelectedByPath] = useState<Record<string, string>>(
    {}
  );

  useEffect(() => {
    if (!manifest) return;
    setSelectedByPath((prev) => {
      const next = { ...prev };
      for (const dll of dlls) {
        const list = recordsForKind(manifest, dll.kind).slice(0, 40);
        if (list.length === 0) continue;
        const current = next[dll.path];
        const stillValid =
          current &&
          list.some((r) => `${r.version}::${r.md5Hash}` === current);
        if (!stillValid) {
          next[dll.path] = `${list[0].version}::${list[0].md5Hash}`;
        }
      }
      return next;
    });
  }, [manifest, dlls]);

  const kindCounts = dlls.reduce<Record<string, number>>((acc, d) => {
    acc[d.kind] = (acc[d.kind] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      {/* Calm DLSS 4 NVIDIA Driver Preset Row */}
      {dlssPreset?.supported && (
        <section className="pb-5 border-b border-white/[0.075] flex items-center justify-between gap-5 flex-wrap">
          <div className="space-y-0.5 max-w-xl">
            <div className="text-[14.5px] font-medium text-[#ededee]">
              {t.dlss4PresetTitle}
            </div>
            <p className="text-[12.5px] text-[#71717a] leading-[1.6]">
              {t.dlss4PresetSubtitle}
            </p>
          </div>
          <div className="inline-flex bg-[var(--bg-rail)] border border-white/[0.075] rounded-lg p-[3px] gap-[3px] flex-wrap">
            {(
              [
                ["default", t.dlss4PresetDefault],
                ["latest", t.dlss4PresetLatest],
                ["presetK", t.dlss4PresetK],
                ["presetJ", t.dlss4PresetJ],
                ["presetE", t.dlss4PresetE],
              ] as const
            ).map(([value, label]) => {
              const active = dlssPreset.preset === value;
              return (
                <button
                  key={value}
                  type="button"
                  disabled={savingPreset}
                  onClick={() => onChangeDlssPreset(value)}
                  className={`h-[30px] px-3 rounded-md text-[12.5px] transition-colors cursor-pointer disabled:opacity-45 ${
                    active
                      ? "bg-[var(--bg-raised)] border border-white/[0.14] text-[#ededee] font-medium"
                      : "border border-transparent text-[#9c9ca5] hover:text-[#ededee]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Detected Libraries Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="space-y-0.5">
          <div className="text-[13px] font-medium text-[#9c9ca5]">
            {t.swapperTitle}
          </div>
          <p className="text-[12.5px] text-[#6c6c75]">{t.swapperBenefitNote}</p>
        </div>

        <button
          type="button"
          disabled={loadingManifest}
          onClick={onRefreshManifest}
          className="h-8 px-3 rounded-lg bg-transparent hover:bg-white/[0.04] border border-white/[0.12] text-[12.5px] font-medium text-[#9c9ca5] hover:text-[#ededee] inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loadingManifest ? "animate-spin" : ""}`}
            strokeWidth={1.6}
          />
          <span>{t.swapperRefreshList}</span>
        </button>
      </div>

      {loadingManifest && !manifest ? (
        <div className="py-12 text-[14px] text-[#9c9ca5]">
          {t.swapperLoadingManifest}...
        </div>
      ) : dlls.length === 0 ? (
        <div className="py-12 border-t border-white/[0.075] text-[14px] text-[#9c9ca5]">
          {t.swapperNoDllsFound}
        </div>
      ) : (
        <div className="divide-y divide-white/[0.075] border-y border-white/[0.075]">
          {dlls.map((dll) => {
            const options = recordsForKind(manifest, dll.kind);
            const selectedKey = selectedByPath[dll.path] ?? "";
            const chosenRecord =
              options.find((r) => `${r.version}::${r.md5Hash}` === selectedKey) ??
              options[0];
            const anyBusy = busyDllOp !== null;
            const isSwappingThis =
              busyDllOp?.path === dll.path && busyDllOp.op === "swap";
            const isRestoringThis =
              busyDllOp?.path === dll.path && busyDllOp.op === "restore";
            const isSameAsCurrent =
              chosenRecord &&
              dll.md5Hash &&
              chosenRecord.md5Hash.toUpperCase() === dll.md5Hash.toUpperCase();
            const rowProgress = isSwappingThis
              ? downloadsByTask[`dlssSwap:${dll.kind}`] ?? null
              : null;
            const hasMultipleOfKind = (kindCounts[dll.kind] ?? 0) > 1;

            return (
              <div key={dll.path} className="py-4 space-y-3">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-baseline gap-2.5 flex-wrap">
                      <span className="text-[14.5px] font-medium text-[#ededee]">
                        {t.swapperKindLabels[dll.kind] ?? dll.filename}
                      </span>
                      <bdi
                        dir="ltr"
                        className="font-mono-data text-[12px] text-[#6c6c75]"
                      >
                        {hasMultipleOfKind
                          ? formatRelativeDllPath(dll.path, gameRoot)
                          : dll.filename}
                      </bdi>
                    </div>

                    <div className="flex items-center gap-2.5 text-[12.5px] text-[#71717a] flex-wrap">
                      <span>
                        {t.swapperCurrentVer}:{" "}
                        <bdi
                          dir="ltr"
                          className="font-mono-data text-[#b0b0b8]"
                        >
                          {dll.currentVersion ?? "—"}
                        </bdi>
                      </span>
                      {dll.hasBackup && (
                        <>
                          <span className="text-white/15">·</span>
                          <span>
                            {t.swapperOriginalVer}:{" "}
                            <bdi
                              dir="ltr"
                              className="font-mono-data text-[#71717a]"
                            >
                              {dll.originalVersion ?? t.swapperOriginalVer}
                            </bdi>
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Calm version selector & neutral actions */}
                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <select
                      aria-label={t.swapperChooseVer}
                      value={selectedKey}
                      disabled={options.length === 0 || anyBusy}
                      onChange={(e) =>
                        setSelectedByPath((prev) => ({
                          ...prev,
                          [dll.path]: e.target.value,
                        }))
                      }
                      className="h-[34px] px-3 rounded-lg bg-[var(--bg-surface)] border border-white/[0.08] text-[12.5px] font-mono-data text-[#ededee] min-w-[205px] disabled:opacity-45"
                    >
                      {options.length === 0 ? (
                        <option value="">—</option>
                      ) : (
                        options.slice(0, 40).map((r) => (
                          <option
                            key={`${r.version}::${r.md5Hash}`}
                            value={`${r.version}::${r.md5Hash}`}
                            className="bg-[#18181b]"
                          >
                            v{r.version}
                            {r.isCached ? ` (${t.swapperCached})` : ""}
                          </option>
                        ))
                      )}
                    </select>

                    <button
                      type="button"
                      disabled={
                        !chosenRecord || anyBusy || Boolean(isSameAsCurrent)
                      }
                      onClick={() =>
                        chosenRecord && onSwap(dll.path, chosenRecord)
                      }
                      className={`h-[34px] px-3.5 rounded-lg text-[12.5px] font-medium transition-colors cursor-pointer ${
                        isSameAsCurrent
                          ? "bg-transparent border border-white/[0.075] text-[#6c6c75] cursor-default"
                          : "bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.14] text-[#ededee] disabled:opacity-40"
                      }`}
                    >
                      {isSwappingThis
                        ? t.swapperSwapping
                        : isSameAsCurrent
                          ? t.swapperAppliedBadge
                          : t.swapperApply}
                    </button>

                    {dll.hasBackup && (
                      <button
                        type="button"
                        disabled={anyBusy}
                        onClick={() => onRestore(dll.kind, dll.path)}
                        className="h-[34px] px-3 rounded-lg bg-transparent hover:bg-white/[0.04] disabled:opacity-40 border border-white/[0.12] text-[12.5px] font-medium text-[#9c9ca5] hover:text-[#ededee] transition-colors cursor-pointer"
                      >
                        {isRestoringThis
                          ? t.swapperRestoring
                          : t.swapperRestore}
                      </button>
                    )}
                  </div>
                </div>

                {rowProgress && (
                  <DownloadProgressBar t={t} progress={rowProgress} compact />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
