import { useState } from "react";
import { ChevronDown, ChevronUp, Play } from "lucide-react";
import type { Dictionary } from "../i18n";
import type { DownloadProgressEvent, MfgUnlockerGameStatus } from "../types";
import { DownloadProgressBar } from "./DownloadProgressBar";

interface Rtx40MfgTabProps {
  t: Dictionary;
  lang: "ar" | "en";
  status: MfgUnlockerGameStatus | null;
  selectedProxy: string;
  busy: string | null;
  downloadProgress: DownloadProgressEvent | null;
  onChangeProxy: (proxy: string) => void;
  onInstall: () => void;
  onUninstall: () => void;
  onLaunchGame: () => void;
  onOpenFolder: () => void;
}

const DEFAULT_PROXIES = [
  "version.dll",
  "winmm.dll",
  "dinput8.dll",
  "winhttp.dll",
  "dxgi.dll",
  "d3d12.dll",
];

function Keycap({ children }: { children: string }) {
  return (
    <kbd
      dir="ltr"
      className="inline-flex items-center px-2 py-0.5 mx-0.5 rounded-md bg-[#222225] border border-white/[0.14] border-b-2 border-b-white/[0.22] font-mono-data text-[12px] font-medium text-[#ededed] align-baseline"
    >
      {children}
    </kbd>
  );
}

export function Rtx40MfgTab({
  t,
  lang,
  status,
  selectedProxy,
  busy,
  downloadProgress,
  onChangeProxy,
  onInstall,
  onUninstall,
  onLaunchGame,
  onOpenFolder,
}: Rtx40MfgTabProps) {
  const [showCompat, setShowCompat] = useState(false);

  const isInstalled = Boolean(status?.installed);
  const proxies = status?.availableProxies?.length
    ? status.availableProxies
    : DEFAULT_PROXIES;
  const proxyChanged =
    isInstalled &&
    Boolean(status?.activeProxy) &&
    status?.activeProxy !== selectedProxy;
  const versionLabel = status?.installedVersion ?? status?.packageVersion;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_290px] gap-8 items-start">
      {/* Main Column */}
      <div className="space-y-8 min-w-0">
        {/* Quiet Header */}
        <header className="space-y-2 pb-6 border-b border-white/[0.08]">
          <h2 className="text-[18px] font-medium leading-[1.4] text-[#ededed]">
            {lang === "ar" ? (
              <>
                مضاعفة الإطارات لكروت{" "}
                <bdi dir="ltr" className="font-mono-data">
                  RTX 4000
                </bdi>
              </>
            ) : (
              t.rtx40MfgTitle
            )}
          </h2>
          <p className="text-[14px] text-[#a1a1a6] leading-[1.7] max-w-2xl">
            {lang === "ar" ? (
              <>
                يفتح خيارات{" "}
                <bdi dir="ltr" className="text-[#ededed]">
                  3X
                </bdi>{" "}
                و{" "}
                <bdi dir="ltr" className="text-[#ededed]">
                  4X
                </bdi>{" "}
                حتى{" "}
                <bdi dir="ltr" className="text-[#ededed]">
                  6X
                </bdi>{" "}
                في ألعاب{" "}
                <bdi dir="ltr">DLSS Frame Generation</bdi> بدل الاقتصار على{" "}
                <bdi dir="ltr">2X</bdi>
              </>
            ) : (
              t.rtx40MfgSubtitle
            )}
          </p>
        </header>

        {/* Clear 3-Step Guide on Flat Hairline Rows */}
        <section className="space-y-3">
          <h3 className="text-[14px] font-medium text-[#a1a1a6]">
            {t.rtx40StepsHeading}
          </h3>
          <ol className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
            {/* Step 1 */}
            <li className="py-4 flex items-start gap-3">
              <span className="w-5 font-mono-data tabular-nums text-[13px] text-[#7e7e85] shrink-0 pt-0.5">
                1.
              </span>
              <div className="space-y-1 min-w-0">
                <div className="text-[15px] font-medium text-[#ededed] leading-[1.5]">
                  {t.rtx40Step1Title}
                </div>
                <p className="text-[14px] text-[#a1a1a6] leading-[1.7]">
                  {t.rtx40Step1Desc}
                </p>
              </div>
            </li>

            {/* Step 2 */}
            <li className="py-4 flex items-start gap-3">
              <span className="w-5 font-mono-data tabular-nums text-[13px] text-[#7e7e85] shrink-0 pt-0.5">
                2.
              </span>
              <div className="space-y-1 min-w-0">
                <div className="text-[15px] font-medium text-[#ededed] leading-[1.5]">
                  {lang === "ar" ? (
                    <>
                      شغّل اللعبة وفعّل{" "}
                      <bdi dir="ltr">Frame Generation</bdi>
                    </>
                  ) : (
                    t.rtx40Step2Title
                  )}
                </div>
                <p className="text-[14px] text-[#a1a1a6] leading-[1.7]">
                  {lang === "ar" ? (
                    <>
                      من إعدادات الرسوميات داخل اللعبة، حتى لو أظهرت اللعبة خيار{" "}
                      <bdi dir="ltr">2X</bdi> فقط
                    </>
                  ) : (
                    t.rtx40Step2Desc
                  )}
                </p>
              </div>
            </li>

            {/* Step 3 */}
            <li className="py-4 flex items-start gap-3">
              <span className="w-5 font-mono-data tabular-nums text-[13px] text-[#7e7e85] shrink-0 pt-0.5">
                3.
              </span>
              <div className="space-y-1 min-w-0">
                <div className="text-[15px] font-medium text-[#ededed] leading-[1.5]">
                  {lang === "ar" ? (
                    <>
                      اضغط <Keycap>Backspace</Keycap> واختر{" "}
                      <bdi dir="ltr">3X</bdi> أو <bdi dir="ltr">4X</bdi>
                    </>
                  ) : (
                    <>
                      Press <Keycap>Backspace</Keycap> and choose{" "}
                      <bdi dir="ltr">3X</bdi> or <bdi dir="ltr">4X</bdi>
                    </>
                  )}
                </div>
                <p className="text-[14px] text-[#a1a1a6] leading-[1.7]">
                  {lang === "ar" ? (
                    <>
                      من القائمة داخل اللعبة، غيّر{" "}
                      <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                        MFG mode
                      </bdi>{" "}
                      من{" "}
                      <bdi dir="ltr" className="font-mono-data">
                        Follow game
                      </bdi>{" "}
                      إلى{" "}
                      <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                        3x
                      </bdi>{" "}
                      أو{" "}
                      <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                        4x
                      </bdi>
                    </>
                  ) : (
                    <>
                      Inside the overlay, change{" "}
                      <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                        MFG mode
                      </bdi>{" "}
                      from{" "}
                      <bdi dir="ltr" className="font-mono-data">
                        Follow game
                      </bdi>{" "}
                      to{" "}
                      <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                        3x
                      </bdi>{" "}
                      or{" "}
                      <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                        4x
                      </bdi>
                    </>
                  )}
                </p>
              </div>
            </li>
          </ol>
        </section>

        {/* Quiet Troubleshooting Disclosure (Proxy Filename) */}
        <section className="rounded-xl bg-[#1a1a1c] border border-white/[0.08]">
          <button
            type="button"
            aria-expanded={showCompat}
            onClick={() => setShowCompat((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between gap-4 text-[14px] font-medium text-[#a1a1a6] hover:text-[#ededed] transition-colors cursor-pointer"
          >
            <span>
              {lang === "ar" ? (
                <>
                  في حال لم تفتح قائمة <bdi dir="ltr">Backspace</bdi> داخل اللعبة
                </>
              ) : (
                t.rtx40CompatToggle
              )}
            </span>
            {showCompat ? (
              <ChevronUp className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            )}
          </button>

          {showCompat && (
            <div className="px-5 pb-5 pt-4 border-t border-white/[0.08] space-y-4">
              <p className="text-[13px] text-[#a1a1a6] leading-[1.7]">
                {lang === "ar" ? (
                  <>
                    بعض الألعاب لا تحمّل{" "}
                    <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                      version.dll
                    </bdi>{" "}
                    تلقائياً. اختر اسماً بديلاً مثل{" "}
                    <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                      winmm.dll
                    </bdi>{" "}
                    أو{" "}
                    <bdi dir="ltr" className="font-mono-data text-[#ededed]">
                      dxgi.dll
                    </bdi>{" "}
                    ثم احفظ التغيير
                  </>
                ) : (
                  t.rtx40CompatDesc
                )}
              </p>

              <div className="flex items-center justify-between gap-4 flex-wrap">
                <label
                  htmlFor="rtx40-proxy-select"
                  className="text-[13px] text-[#a1a1a6]"
                >
                  {t.rtx40MfgProxyLabel}
                </label>
                <select
                  id="rtx40-proxy-select"
                  value={selectedProxy}
                  disabled={busy !== null}
                  onChange={(e) => onChangeProxy(e.target.value)}
                  className="h-9 px-3 rounded-lg bg-[#141415] border border-white/[0.1] font-mono-data text-[13px] text-[#ededed] min-w-[168px]"
                >
                  {proxies.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Side Action & Summary Rail (single primary action, matching EzzFrame chrome) */}
      <aside className="rounded-[11px] bg-[var(--bg-surface)] border border-white/[0.075] p-[18px] space-y-4 lg:sticky lg:top-6">
        <div className="space-y-2.5">
          {!isInstalled || proxyChanged ? (
            <button
              type="button"
              disabled={busy !== null || !status}
              onClick={onInstall}
              className="w-full h-10 rounded-lg bg-[#e2e2e6] hover:bg-white disabled:opacity-45 text-[#121214] font-semibold text-[13.5px] transition-colors cursor-pointer"
            >
              {busy === "mfgInstall"
                ? t.installing
                : proxyChanged
                  ? t.applyConfigAction
                  : t.installAction}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy !== null}
              onClick={onLaunchGame}
              className="w-full h-10 rounded-lg bg-[#e2e2e6] hover:bg-white disabled:opacity-45 text-[#121214] font-semibold text-[13.5px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>{t.launchGame}</span>
            </button>
          )}

          {busy === "mfgInstall" && downloadProgress && (
            <DownloadProgressBar t={t} progress={downloadProgress} compact />
          )}

          {isInstalled && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={onUninstall}
              className="w-full h-10 rounded-xl bg-transparent hover:bg-[#e5484d]/12 disabled:opacity-45 border border-[#e5484d]/35 text-[14px] font-medium text-[#f29ca0] transition-colors cursor-pointer"
            >
              {busy === "mfgUninstall" ? t.uninstalling : t.uninstallAction}
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-white/[0.08] space-y-3 text-[13px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7e7e85]">{t.rtx40SummaryStatus}</span>
            <span
              className={
                isInstalled ? "text-[#4cc38a] font-medium" : "text-[#a1a1a6]"
              }
            >
              {isInstalled ? t.installedBadge : t.notInstalledBadge}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7e7e85]">{t.summaryProxy}</span>
            <bdi dir="ltr" className="font-mono-data text-[#ededed]">
              {status?.activeProxy ?? selectedProxy}
            </bdi>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[#7e7e85]">{t.rtx40SummaryHotkey}</span>
            <Keycap>Backspace</Keycap>
          </div>

          {versionLabel && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#7e7e85]">{t.rtx40SummaryVersion}</span>
              <bdi dir="ltr" className="font-mono-data text-[#a1a1a6]">
                v{versionLabel}
              </bdi>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenFolder}
          className="w-full h-9 rounded-lg bg-[#222225] hover:bg-[#2a2a2e] border border-white/[0.08] text-[13px] font-medium text-[#ededed] transition-colors cursor-pointer"
        >
          {t.openFolder}
        </button>
      </aside>
    </div>
  );
}
