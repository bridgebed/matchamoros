import qrcode from "qrcode-generator";

/** Trazo de un QR; un módulo mide 1. */
function qrPath(text: string): { size: number; path: string } {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  let path = "";
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) if (qr.isDark(row, col)) path += `M${col} ${row}h1v1h-1z`;
  }
  return { size, path };
}

/** Siempre oscuro sobre claro y con margen: así lo leen todas las cámaras. */
export function QrCode({ text, label, className }: { text: string; label: string; className?: string }) {
  const { size, path } = qrPath(text);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`-2 -2 ${size + 4} ${size + 4}`}
      shapeRendering="crispEdges"
      className={`rounded-xl bg-white text-ink ${className ?? ""}`}
    >
      <path d={path} fill="currentColor" />
    </svg>
  );
}
