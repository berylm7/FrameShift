import type { ReactNode } from "react";
import { X } from "lucide-react";

export type NoticeTone = "warn" | "info" | "danger" | "ok";

interface NoticeBannerProps {
  tone?: NoticeTone;
  variant?: "card" | "flat";
  title?: ReactNode;
  children?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabled?: boolean;
  onDismiss?: () => void;
  dismissLabel?: string;
}

const DOT_CLASS: Record<NoticeTone, string> = {
  warn: "bg-[#d49b4b]",
  info: "bg-[#8a8a95]",
  danger: "bg-[#d9646a]",
  ok: "bg-[#4cc38a]",
};

export function NoticeBanner({
  tone = "info",
  variant = "card",
  title,
  children,
  actionLabel,
  onAction,
  actionDisabled = false,
  onDismiss,
  dismissLabel = "Close",
}: NoticeBannerProps) {
  return (
    <div
      className={`rounded-[10px] border border-white/[0.08] px-[18px] py-[14px] flex items-start justify-between gap-5 ${
        variant === "flat" ? "bg-transparent" : "bg-[var(--bg-surface)]"
      }`}
    >
      <div className="flex items-start gap-3 min-w-0">
        <span
          className={`w-[7px] h-[7px] rounded-full shrink-0 mt-[8px] ${DOT_CLASS[tone]}`}
        />
        <div className="min-w-0 space-y-1">
          {title && (
            <div className="text-[14px] font-medium text-[#ededee] leading-[1.45]">
              {title}
            </div>
          )}
          {children && (
            <div className="text-[13px] text-[#9b9ba3] leading-[1.7]">
              {children}
            </div>
          )}
        </div>
      </div>

      {(actionLabel || onDismiss) && (
        <div className="flex items-center gap-2 shrink-0 self-center">
          {actionLabel && onAction && (
            <button
              type="button"
              disabled={actionDisabled}
              onClick={onAction}
              className="h-8 px-3.5 rounded-lg bg-[var(--bg-raised)] hover:bg-[#2a2a30] border border-white/[0.14] text-[12.5px] font-medium text-[#ededee] transition-colors cursor-pointer disabled:opacity-45"
            >
              {actionLabel}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={dismissLabel}
              className="w-7 h-7 rounded-lg text-[#71717a] hover:text-[#ededee] hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.6} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
