import { qrMatrix } from "@/shared/lib/qr";
import { panel, tileStrip } from "./ornaments";
import { loadBitmap, loadFonts } from "./render";
import { textBlock } from "./text";
import { COLOR, HAND, NUNITO, THEMES } from "./theme";

/** Tamaño A6 (como una postal) a 300 puntos por pulgada. */
export const QR_SIGN_SIZE = { width: 1240, height: 1748 };

const MARGIN = 100;

/** Letrero para el mostrador: nombre, QR de la ficha y el enlace escrito. PNG, para que imprima nítido. */
export async function renderQrSign({ name, url, slug }: { name: string; url: string; slug: string }): Promise<File> {
  const [logo] = await Promise.all([loadBitmap("/brand/logo.png"), loadFonts()]);
  const theme = THEMES.diario;
  const { width, height } = QR_SIGN_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Este navegador no pudo crear la imagen");
  ctx.fillStyle = COLOR.paper;
  ctx.fillRect(0, 0, width, height);
  const strip = width / 12;
  tileStrip(ctx, theme, 0, 0, width, strip);
  tileStrip(ctx, theme, 0, height - strip, width, strip, 3);

  const box = { width: width - MARGIN * 2, align: "center" as const };
  const title = textBlock(ctx, name, theme.display, { ...box, size: 116, maxLines: 2, balance: true, color: theme.forest });
  title.draw(MARGIN, strip + 55 + (250 - title.height) / 2);
  textBlock(ctx, "Menú, horario y promos al día", HAND, { ...box, size: 72, maxLines: 1, color: theme.clayText }).draw(MARGIN, strip + 325);

  // Módulos de tamaño entero: con decimales los bordes salen borrosos.
  const grid = qrMatrix(url);
  const cell = Math.floor(800 / (grid.length + 8));
  const side = cell * (grid.length + 8);
  const left = Math.round((width - side) / 2);
  const top = Math.round(strip + 440);
  panel(ctx, left, top, side, side, 48, "#ffffff");
  ctx.fillStyle = COLOR.ink;
  grid.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) ctx.fillRect(left + (x + 4) * cell, top + (y + 4) * cell, cell, cell);
    }),
  );

  const below = top + side + 30;
  textBlock(ctx, "Escanéame con la cámara", NUNITO(900), { ...box, size: 50, maxLines: 1, color: COLOR.ink }).draw(MARGIN, below);
  textBlock(ctx, url.replace(/^https?:\/\//, ""), NUNITO(700), { ...box, size: 34, maxLines: 2, color: theme.forest }).draw(MARGIN, below + 72);
  ctx.save();
  ctx.beginPath();
  ctx.arc(width / 2, height - strip - 75, 48, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(logo, width / 2 - 49, height - strip - 124, 98, 98);
  ctx.restore();

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("No se pudo crear la imagen");
  return new File([blob], `qr-${slug}.png`, { type: "image/png" });
}
