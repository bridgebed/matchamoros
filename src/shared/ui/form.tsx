import type { ComponentProps, ReactNode } from "react";

const inputClass =
  "min-h-12 w-full rounded-2xl border border-latte bg-card px-4 text-base text-ink focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/20";

export function Field({
  label,
  htmlFor,
  hint,
  errors,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  errors?: string[];
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="font-semibold text-ink">
        {label}
      </label>
      {children}
      {hint ? <p className="text-sm text-forest/80">{hint}</p> : null}
      {errors?.map((e) => (
        <p key={e} className="text-sm text-red-700">
          {e}
        </p>
      ))}
    </div>
  );
}

export function TextInput(props: ComponentProps<"input">) {
  return <input {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function TextArea(props: ComponentProps<"textarea">) {
  return <textarea rows={3} {...props} className={`${inputClass} py-3 ${props.className ?? ""}`} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

type ButtonVariant = "primary" | "special" | "secondary" | "danger" | "ghost";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-forest text-paper",
  /** Terracota con sombra de botón físico: para la acción especial de la pantalla. */
  special: "bg-clay text-clay-ink font-extrabold shadow-[0_5px_0_#b8694d] active:translate-y-0.5 active:shadow-[0_3px_0_#b8694d]",
  secondary: "border border-forest text-forest",
  danger: "border border-red-700 text-red-700",
  ghost: "whitespace-nowrap px-2 text-forest underline",
};

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-12 rounded-2xl px-4 font-semibold disabled:opacity-60 ${buttonVariants[variant]} ${className ?? ""}`}
    />
  );
}

export function StatusMessage({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p role="status" className={ok ? "text-matcha" : "text-red-700"}>
      {children}
    </p>
  );
}
