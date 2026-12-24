import { qrMatrix } from "@/shared/lib/qr";

/** Trazo de un QR; un módulo mide 1. */
function qrPath(text: string): { size: number; path: string } {
  const matrix = qrMatrix(text);
  const path = matrix.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : ""))).join("");
  return { size: matrix.length, path };
}

/** Siempre oscuro sobre claro y con margen: así lo leen todas las cámaras. */
export function QrCode({ text, label, className }: { text: string; label: string; className?: string }) {
  const { size, path } = qrPath(text);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`-4 -4 ${size + 8} ${size + 8}`}
      shapeRendering="crispEdges"
      className={`rounded-xl bg-white text-ink ${className ?? ""}`}
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}
