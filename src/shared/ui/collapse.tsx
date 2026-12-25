import type { ReactNode } from "react";

/** Contenido que se despliega y se recoge empujando lo de abajo. Cerrado no se puede tocar ni enfocar. */
export function Collapse({ open, className = "", children }: { open: boolean; className?: string; children: ReactNode }) {
  return (
    <div
      inert={!open}
      className={`grid duration-300 ease-glide motion-safe:transition-[grid-template-rows,opacity,margin] ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"} ${className}`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
