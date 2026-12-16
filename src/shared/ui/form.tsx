import type { ComponentProps, ReactNode } from "react";

const inputClass =
  "min-h-12 w-full rounded-xl border border-latte bg-white px-4 text-base text-espresso focus:border-coffee focus:outline-none";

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
      <label htmlFor={htmlFor} className="font-semibold text-espresso">
        {label}
      </label>
      {children}
      {hint ? <p className="text-sm text-coffee/80">{hint}</p> : null}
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

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-coffee text-paper",
  secondary: "border border-coffee text-coffee",
  danger: "border border-red-700 text-red-700",
  ghost: "whitespace-nowrap px-2 text-coffee underline",
};

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-12 rounded-xl px-4 font-semibold disabled:opacity-60 ${buttonVariants[variant]} ${className ?? ""}`}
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
