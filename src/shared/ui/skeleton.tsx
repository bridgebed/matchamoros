/** Silueta de algo que viene en camino. `className` da el tamaño. */
export function Skeleton({ className }: { className: string }) {
  return <div aria-hidden className={`animate-pulse rounded-3xl bg-leaf motion-reduce:animate-none ${className}`} />;
}

/** Siluetas de una lista mientras carga; `label` lo dice a los lectores de pantalla. */
export function SkeletonList({ label, itemClassName = "h-20", count = 4 }: { label: string; itemClassName?: string; count?: number }) {
  return (
    <div className="flex flex-col gap-3">
      <p role="status" className="sr-only">
        {label}
      </p>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className={itemClassName} />
      ))}
    </div>
  );
}
