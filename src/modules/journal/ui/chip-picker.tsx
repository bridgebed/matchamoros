"use client";

/** Opciones como fichas; tocar la elegida la quita. */
export function ChipPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { key: string; label: string; emoji: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold text-espresso">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const selected = value === o.key;
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? "" : o.key)}
              className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${
                selected ? "border-coffee bg-coffee text-paper" : "border-latte bg-white text-coffee"
              }`}
            >
              {o.emoji} {o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
