"use client";

/** Interruptor de encendido/apagado con su texto debajo. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex min-h-12 min-w-16 flex-col items-center gap-1 text-xs font-extrabold text-ink disabled:opacity-60"
    >
      <span aria-hidden className={`relative block h-8 w-13 rounded-full transition-colors ${checked ? "bg-forest" : "bg-latte"}`}>
        <span
          className={`absolute top-1 block size-6 rounded-full bg-card shadow-soft transition-[left] ${checked ? "left-6" : "left-1"}`}
        />
      </span>
      {label}
    </button>
  );
}
