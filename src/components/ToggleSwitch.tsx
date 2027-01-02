interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  ariaLabel?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}: ToggleSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex items-center w-[38px] h-[21px] rounded-full border transition-colors shrink-0 cursor-pointer disabled:opacity-45 ${
        checked
          ? "bg-[var(--toggle-on-bg)] border-[var(--toggle-on-border)]"
          : "bg-[#222226] border-white/[0.14]"
      }`}
    >
      <span
        className={`absolute top-[2px] w-[15px] h-[15px] rounded-full transition-all ${
          checked
            ? "end-[2px] bg-[var(--toggle-on-knob)]"
            : "start-[2px] bg-[#9898a1]"
        }`}
      />
    </button>
  );
}
