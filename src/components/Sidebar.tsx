import {
  Coffee,
  Languages,
  Layers,
  LayoutGrid,
  Save,
  Settings,
} from "lucide-react";
import { EzzFrameLogo } from "./EzzFrameLogo";
import type { Dictionary } from "../i18n";
import type { AppSection, AppUpdateInfo, SystemReadiness } from "../types";

interface SidebarProps {
  t: Dictionary;
  system: SystemReadiness;
  appVersion: string;
  appUpdate: AppUpdateInfo | null;
  activeSection: AppSection;
  gamesCount: number;
  arabicCount: number | null;
  savesCount: number | null;
  modsCount: number | null;
  onSelectSection: (section: AppSection) => void;
  onOpenSystemSettings: () => void;
  onOpenDiscord: () => void;
  onOpenSupport: () => void;
}

export function Sidebar({
  t,
  system,
  appVersion,
  appUpdate,
  activeSection,
  gamesCount,
  arabicCount,
  savesCount,
  modsCount,
  onSelectSection,
  onOpenSystemSettings,
  onOpenDiscord,
  onOpenSupport,
}: SidebarProps) {
  const isRtx = system.gpuFamily === "nvidiaRtx";
  const isKnownNonRtx =
    system.gpuFamily === "amdRdna4" ||
    system.gpuFamily === "amdRdna3" ||
    system.gpuFamily === "amdRdna2" ||
    system.gpuFamily === "amdRdna1" ||
    system.gpuFamily === "amdOther" ||
    system.gpuFamily === "intelArc" ||
    system.gpuFamily === "nvidiaGtx16" ||
    system.gpuFamily === "nvidiaGtx";
  const allReady = isRtx
    ? system.driverMeetsFloor && system.hags === "enabled"
    : isKnownNonRtx;

  const shortGpu = system.gpuName
    .replace(/^NVIDIA GeForce\s+/i, "")
    .replace(/^AMD Radeon\s+/i, "Radeon ");

  const navItems: Array<{
    key: Exclude<AppSection, "settings">;
    label: string;
    count: string | null;
    icon: typeof LayoutGrid;
  }> = [
    {
      key: "library",
      label: t.navLibrary,
      count: gamesCount > 0 ? String(gamesCount) : null,
      icon: LayoutGrid,
    },
    {
      key: "arabic",
      label: t.navArabic,
      count: arabicCount && arabicCount > 0 ? String(arabicCount) : null,
      icon: Languages,
    },
    {
      key: "saves",
      label: t.navSaves,
      count: savesCount && savesCount > 0 ? String(savesCount) : null,
      icon: Save,
    },
    {
      key: "mods",
      label: t.navMods,
      count: modsCount && modsCount > 0 ? `${modsCount}+` : null,
      icon: Layers,
    },
  ];

  return (
    <aside className="w-[236px] shrink-0 bg-[var(--bg-rail)] border-e border-white/[0.075] flex flex-col justify-between px-3.5 py-[18px] select-none">
      <div>
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 px-2 pb-4 mb-2 border-b border-white/[0.075]">
          <button
            type="button"
            onClick={() => onSelectSection("library")}
            className="flex items-center gap-2.5 cursor-pointer min-w-0"
          >
            <EzzFrameLogo size={25} />
            <bdi
              dir="ltr"
              className="text-[16.5px] font-semibold text-[#ededee] leading-none truncate"
            >
              {t.appName}
            </bdi>
          </button>
          {appVersion && (
            <bdi
              dir="ltr"
              className="font-mono-data text-[11px] text-[#6c6c75] bg-white/[0.04] border border-white/[0.07] px-1.5 py-0.5 rounded-md shrink-0"
            >
              v{appVersion}
            </bdi>
          )}
        </div>

        {/* Section Label + Primary Nav */}
        <div className="text-[11.5px] font-medium text-[#6c6c75] px-2.5 pt-2 pb-1.5">
          {t.sidebarSectionsLabel}
        </div>
        <nav className="flex flex-col gap-0.5">
          {navItems.map(({ key, label, count, icon: Icon }) => {
            const active = activeSection === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelectSection(key)}
                className={`relative h-[38px] px-2.5 rounded-[9px] flex items-center justify-between gap-2 text-[13.5px] border transition-colors cursor-pointer ${
                  active
                    ? "bg-white/[0.065] border-white/[0.06] text-[#ededee] font-medium"
                    : "border-transparent text-[#9c9ca5] hover:text-[#ededee] hover:bg-white/[0.03]"
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -start-3.5 top-2 bottom-2 w-[2.5px] rounded-e bg-[var(--accent)]"
                  />
                )}
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-[16px] h-[16px] shrink-0 ${
                      active ? "text-[#ededee]" : "text-[#8e8e98]"
                    }`}
                    strokeWidth={1.65}
                  />
                  <span className="truncate">{label}</span>
                </span>
                {count && (
                  <bdi
                    dir="ltr"
                    className={`font-mono-data text-[11px] px-1.5 py-0.5 rounded-full shrink-0 ${
                      active
                        ? "bg-white/[0.08] text-[#c4c4cc]"
                        : "bg-white/[0.04] text-[#6c6c75]"
                    }`}
                  >
                    {count}
                  </bdi>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utility Dock */}
      <div className="pt-3 border-t border-white/[0.075] flex flex-col gap-2">
        {/* Compact System / GPU Readiness Card */}
        <button
          type="button"
          onClick={onOpenSystemSettings}
          title={system.gpuName}
          className="w-full text-start rounded-[10px] bg-[var(--bg-surface)] hover:bg-[var(--bg-raised)] border border-white/[0.075] px-3 py-2.5 transition-colors cursor-pointer space-y-1"
        >
          <div className="flex items-center justify-between gap-2">
            <bdi
              dir="ltr"
              className="text-[12.5px] font-medium text-[#ededee] truncate"
            >
              {shortGpu}
            </bdi>
            <span
              className={`w-[7px] h-[7px] rounded-full shrink-0 ${
                allReady ? "bg-[#4cc38a]" : "bg-[#d49b4b]"
              }`}
            />
          </div>
          <div className="flex items-center gap-1.5 text-[11.5px] text-[#71717a] truncate">
            <span>{allReady ? t.systemReady : t.systemAttention}</span>
            {isRtx && (
              <>
                <span>·</span>
                <bdi dir="ltr" className="font-mono-data">
                  {system.hags === "enabled" ? "HAGS ON" : "HAGS OFF"}
                </bdi>
              </>
            )}
          </div>
        </button>

        {/* Settings Entry */}
        <button
          type="button"
          onClick={() => onSelectSection("settings")}
          className={`relative h-[36px] px-2.5 rounded-[9px] flex items-center justify-between gap-2 text-[13.5px] border transition-colors cursor-pointer ${
            activeSection === "settings"
              ? "bg-white/[0.065] border-white/[0.06] text-[#ededee] font-medium"
              : "border-transparent text-[#9c9ca5] hover:text-[#ededee] hover:bg-white/[0.03]"
          }`}
        >
          {activeSection === "settings" && (
            <span
              aria-hidden="true"
              className="absolute -start-3.5 top-2 bottom-2 w-[2.5px] rounded-e bg-[var(--accent)]"
            />
          )}
          <span className="flex items-center gap-2.5">
            <Settings
              className={`w-[16px] h-[16px] shrink-0 ${
                activeSection === "settings" ? "text-[#ededee]" : "text-[#8e8e98]"
              }`}
              strokeWidth={1.65}
            />
            <span>{t.navSettings}</span>
          </span>
          {appUpdate?.available && (
            <span
              title={`${t.appUpdateAvailable} v${appUpdate.latestVersion ?? ""}`}
              className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0"
            />
          )}
        </button>

        {/* Discord & Support Row */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenDiscord}
            title={t.discordTooltip}
            className="flex-1 h-8 rounded-lg border border-white/[0.075] hover:bg-[#5865F2]/12 hover:border-[#5865F2]/35 text-[12px] font-medium text-[#9c9ca5] hover:text-[#ededee] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[#7984f5] shrink-0"
            >
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66z" />
            </svg>
            <span>{t.discordButton}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSupport}
            className="flex-1 h-8 rounded-lg border border-white/[0.075] hover:bg-white/[0.05] text-[12px] font-medium text-[#9c9ca5] hover:text-[#ededee] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Coffee
              className="w-3.5 h-3.5 text-[#d49b4b] shrink-0"
              strokeWidth={1.75}
            />
            <span>{t.supportButton}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
