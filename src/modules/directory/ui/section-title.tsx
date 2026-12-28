import type { ReactNode } from "react";

/** Título de una tarjeta de la ficha pública. */
export const SectionTitle = ({ children }: { children: ReactNode }) => <h2 className="mb-2.5 font-serif text-xl font-semibold">{children}</h2>;
