import type { Dictionary } from "../i18n";
import type {
  DownloadProgressEvent,
  GpuFamily,
  OptiScalerConfig,
  OptiScalerGameStatus,
} from "../types";
import { DownloadProgressBar } from "./DownloadProgressBar";
import { NoticeBanner } from "./NoticeBanner";
import { ToggleSwitch } from "./ToggleSwitch";

interface OptiScalerTabProps {
  t: Dictionary;
  gpuFamily: GpuFamily;
  status: OptiScalerGameStatus | null;
  config: OptiScalerConfig;
  busy: string | null;
  downloadProgress: DownloadProgressEvent | null;
  onChangeConfig: (next: OptiScalerConfig) => void;
  onInstall: () => void;
  onUninstall: () => void;
  onOpenFolder: () => void;
}

export function OptiScalerTab({
  t,
  gpuFamily,
  status,
  config,
  busy,
  downloadProgress,
  onChangeConfig,
  onInstall,
  onUninstall,
  onOpenFolder,
}: OptiScalerTabProps) {
  const isLegacyOrGtx =
    gpuFamily === "nvidiaGtx16" ||
    gpuFamily === "nvidiaGtx" ||
    gpuFamily === "amdRdna1" ||
    gpuFamily === "amdOther";

  const gpuNote =
    gpuFamily === "amdRdna4"
      ? t.optiGpuNoteRdna4
      : gpuFamily === "amdRdna3" || gpuFamily === "amdRdna2"
        ? t.optiGpuNoteRdna23
        : gpuFamily === "amdRdna1"
          ? t.optiGpuNoteRdna1
          : gpuFamily === "nvidiaGtx16"
            ? t.optiGpuNoteGtx16
            : gpuFamily === "nvidiaGtx"
              ? t.optiGpuNoteGtxLegacy
              : gpuFamily === "nvidiaRtx"
                ? t.optiGpuNoteRtx
                : t.optiGpuNoteLegacy;

  const upscalerOptions = isLegacyOrGtx
    ? ([
        ["fsr31", "FSR 3.1", t.optiFsr31Desc],
        ["xess", "XeSS 3", t.optiXessDesc],
        ["fsr4", "FSR 4.1.2", t.optiFsr4Desc],
      ] as const)
    : ([
        ["fsr4", "FSR 4.1.2", t.optiFsr4Desc],
        ["fsr31", "FSR 3.1", t.optiFsr31Desc],
        ["xess", "XeSS 3", t.optiXessDesc],
      ] as const);

  const selectedUpscalerDesc =
    upscalerOptions.find(([k]) => k === config.upscaler)?.[2] ?? gpuNote;

  const isInstalled = Boolean(status?.installed);
  const proxies = status?.availableProxies ?? [
    "dxgi.dll",
    "winmm.dll",
    "version.dll",
    "dbghelp.dll",
    "d3d12.dll",
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-10 items-start">
      {/* Main Calm Flat Hairline Configuration Column */}
      <div className="space-y-5 min-w-0">
        {isLegacyOrGtx ? (
          <NoticeBanner tone="info" variant="flat" title={t.optiGtxGuideTitle}>
            {t.optiGtxGuideSteps}
          </NoticeBanner>
        ) : (
          <p className="text-[13.5px] text-[#9c9ca5] leading-[1.65]">
            {gpuNote}
          </p>
        )}

        <div className="divide-y divide-white/[0.075] border-y border-white/[0.075]">
          {/* Upscaler */}
          <div className="py-4 flex items-center justify-between gap-6 flex-wrap">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="text-[14px] font-medium text-[#ededee]">
                {t.optiUpscalerTitle}
              </div>
              <div className="text-[12.5px] text-[#71717a]">
                {selectedUpscalerDesc}
              </div>
            </div>
            <div className="inline-flex bg-[var(--bg-rail)] border border-white/[0.075] rounded-lg p-[3px] gap-[3px] shrink-0">
              {upscalerOptions.map(([key, label]) => {
                const active = config.upscaler === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, upscaler: key })}
                    className={`h-[30px] px-3 rounded-md font-mono-data text-[12.5px] transition-colors cursor-pointer ${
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
          </div>

          {/* FSR 4 INT8 Compatibility Mode */}
          {config.upscaler === "fsr4" && (
            <div className="py-4 flex items-center justify-between gap-6 flex-wrap">
              <div className="space-y-0.5 min-w-0 flex-1">
                <div className="text-[14px] font-medium text-[#ededee]">
                  {t.optiInt8Title}
                </div>
                <div className="text-[12.5px] text-[#71717a]">
                  {t.optiInt8Desc}
                </div>
              </div>
              <div className="inline-flex bg-[var(--bg-rail)] border border-white/[0.075] rounded-lg p-[3px] gap-[3px] shrink-0 flex-wrap">
                {(
                  [
                    ["auto", t.optiInt8AutoShort],
                    ["forceLite", "FSR 4 Lite"],
                    ["forceFull", t.optiInt8Full],
                  ] as const
                ).map(([val, label]) => {
                  const active = config.fsr4Int8Mode === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, fsr4Int8Mode: val })
                      }
                      className={`h-[30px] px-3 rounded-md text-[12.5px] transition-colors cursor-pointer ${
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
            </div>
          )}

          {/* Frame Generation Mode */}
          <div className="py-4 flex items-center justify-between gap-6 flex-wrap">
            <div className="space-y-0.5 min-w-0 flex-1">
              <div className="text-[14px] font-medium text-[#ededee]">
                {t.optiFgTitle}
              </div>
              <div className="text-[12.5px] text-[#71717a]">
                {t.optiFgDesc}
              </div>
            </div>
            <div className="inline-flex bg-[var(--bg-rail)] border border-white/[0.075] rounded-lg p-[3px] gap-[3px] shrink-0">
              {(
                [
                  ["fsrfg", "FSR-FG"],
                  ["nukems", "Nukem FSR3"],
                  ["off", t.optiFgOff],
                ] as const
              ).map(([val, label]) => {
                const active = config.frameGen === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => onChangeConfig({ ...config, frameGen: val })}
                    className={`h-[30px] px-3 rounded-md text-[12.5px] transition-colors cursor-pointer ${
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
          </div>

          {/* DXGI Spoof Toggle */}
          <div className="py-4 flex items-center justify-between gap-6">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[14px] font-medium text-[#ededee]">
                {t.optiSpoofLabel}
              </div>
            </div>
            <ToggleSwitch
              checked={config.spoofDxgi}
              onChange={(checked) =>
                onChangeConfig({ ...config, spoofDxgi: checked })
              }
              ariaLabel={t.optiSpoofLabel}
            />
          </div>

          {/* Watermark Toggle */}
          <div className="py-4 flex items-center justify-between gap-6">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[14px] font-medium text-[#ededee]">
                {t.optiWatermarkLabel}
              </div>
            </div>
            <ToggleSwitch
              checked={config.watermark}
              onChange={(checked) =>
                onChangeConfig({ ...config, watermark: checked })
              }
              ariaLabel={t.optiWatermarkLabel}
            />
          </div>

          {/* Proxy DLL Selector */}
          <div className="py-4 flex items-center justify-between gap-6 flex-wrap">
            <div className="space-y-0.5 min-w-0">
              <div className="text-[14px] font-medium text-[#ededee]">
                {t.optiProxyLabel}
              </div>
            </div>
            <select
              value={config.proxyName}
              onChange={(e) =>
                onChangeConfig({ ...config, proxyName: e.target.value })
              }
              className="h-9 px-3 rounded-lg bg-[var(--bg-surface)] border border-white/[0.1] text-[13px] font-mono-data text-[#ededee] min-w-[160px]"
            >
              {proxies.map((p) => (
                <option key={p} value={p} className="bg-[#18181b]">
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-[12px] text-[#6c6c75]">{t.optiCredit}</p>
      </div>

      {/* Quiet Side Action & Summary Rail */}
      <aside className="rounded-[11px] bg-[var(--bg-surface)] border border-white/[0.075] p-[18px] space-y-4 lg:sticky lg:top-6">
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={busy !== null || !status}
            onClick={onInstall}
            className="w-full h-10 rounded-lg bg-[#e2e2e6] hover:bg-white disabled:opacity-45 text-[#121214] font-semibold text-[13.5px] transition-colors cursor-pointer"
          >
            {busy === "optiInstall"
              ? t.optiInstalling
              : isInstalled
                ? t.applyConfigAction
                : t.optiInstallAction}
          </button>

          {busy === "optiInstall" && downloadProgress && (
            <DownloadProgressBar t={t} progress={downloadProgress} compact />
          )}

          {isInstalled && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={onUninstall}
              className="w-full h-9 rounded-lg bg-transparent hover:bg-[#e5484d]/10 disabled:opacity-45 border border-[#e5484d]/32 text-[13px] font-medium text-[#f29ca0] transition-colors cursor-pointer"
            >
              {busy === "optiUninstall" ? t.uninstalling : t.uninstallAction}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenFolder}
            className="w-full h-9 rounded-lg bg-transparent hover:bg-white/[0.04] border border-white/[0.12] text-[13px] font-medium text-[#9c9ca5] hover:text-[#ededee] transition-colors cursor-pointer"
          >
            {t.openFolder}
          </button>
        </div>

        <div className="pt-3.5 border-t border-white/[0.075] space-y-2.5 text-[12.5px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6c6c75]">{t.summaryProxy}</span>
            <bdi dir="ltr" className="font-mono-data text-[#9c9ca5]">
              {config.proxyName}
            </bdi>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6c6c75]">OptiScaler</span>
            <bdi dir="ltr" className="font-mono-data text-[#9c9ca5]">
              {status?.installedVersion
                ? `v${status.installedVersion}`
                : status?.engineVersion
                  ? `v${status.engineVersion}`
                  : "Auto"}
            </bdi>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6c6c75]">Upscaler</span>
            <bdi dir="ltr" className="font-mono-data text-[#9c9ca5]">
              {config.upscaler.toUpperCase()}
            </bdi>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6c6c75]">Frame Gen</span>
            <bdi dir="ltr" className="font-mono-data text-[#9c9ca5]">
              {config.frameGen.toUpperCase()}
            </bdi>
          </div>
        </div>
      </aside>
    </div>
  );
}
