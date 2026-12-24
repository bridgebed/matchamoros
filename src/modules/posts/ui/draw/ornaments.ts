import { setFont } from "./text";
import { COLOR, NUNITO, type Theme, type TileColors } from "./theme";

/** Piezas decorativas de Matchamoros: azulejos, timbre, toldo, sello, taza. Todas reciben píxeles del lienzo. */
type Ctx = CanvasRenderingContext2D;

function within(ctx: Ctx, x: number, y: number, scale: number, draw: () => void, degrees = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((degrees * Math.PI) / 180);
  ctx.scale(scale, scale);
  draw();
  ctx.restore();
}

export function circle(ctx: Ctx, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function panel(ctx: Ctx, x: number, y: number, w: number, h: number, radius: number | number[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

export function dashedLine(ctx: Ctx, x: number, y: number, width: number, color: string, thickness = 4) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.setLineDash([thickness * 3, thickness * 2]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + width, y);
  ctx.stroke();
  ctx.restore();
}

const heart = (ctx: Ctx, x: number, y: number, scale: number, color: string, degrees = 0) =>
  within(ctx, x, y, scale, () => {
    ctx.fillStyle = color;
    ctx.fill(new Path2D("M0 9C-14-1-8-12 0-5 8-12 14-1 0 9Z"));
  }, degrees);

const bean = (ctx: Ctx, x: number, y: number, color: string, groove: string, degrees: number) =>
  within(ctx, x, y, 1, () => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = groove;
    ctx.lineWidth = 2.6;
    ctx.stroke(new Path2D("M0-13C-6-4 6 4 0 13"));
  }, degrees);

/** Un azulejo de 100×100. Las esquinas se completan con las del vecino; sueltos van sin ellas. */
function tile(ctx: Ctx, [design, background, shape, detail]: TileColors, corners = true) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 100, 100);
  ctx.clip();
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 100, 100);
  for (const [x, y] of corners ? [[0, 0], [100, 0], [0, 100], [100, 100]] : []) {
    circle(ctx, x, y, 17, detail);
    circle(ctx, x, y, 8, background);
  }
  const around = (radius: number, draw: (x: number, y: number, degrees: number) => void) => {
    for (const degrees of [0, 90, 180, 270]) {
      const a = (degrees * Math.PI) / 180;
      draw(50 + radius * Math.sin(a), 50 - radius * Math.cos(a), degrees);
    }
  };
  if (design === 0) {
    around(25, (x, y, d) => bean(ctx, x, y, shape, background, d));
    circle(ctx, 50, 50, 7, detail);
  } else if (design === 1) {
    around(21, (x, y, d) => heart(ctx, x, y, 1.45, shape, d));
    circle(ctx, 50, 50, 5, detail);
  } else if (design === 2) {
    ctx.fillStyle = shape;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const r = i % 2 === 0 ? 36 : 19;
      ctx.lineTo(50 + r * Math.sin((Math.PI * i) / 8), 50 - r * Math.cos((Math.PI * i) / 8));
    }
    ctx.fill();
    circle(ctx, 50, 50, 12, background);
    circle(ctx, 50, 50, 6, detail);
  } else {
    for (const degrees of [45, 135, 225, 315]) {
      within(ctx, 50, 50, 1, () => {
        ctx.fillStyle = shape;
        ctx.fill(new Path2D("M0-5C-15-16-12-32 0-42 12-32 15-16 0-5Z"));
      }, degrees);
    }
    around(34, (x, y) => circle(ctx, x, y, 5, detail));
  }
  ctx.restore();
}

/** Franja de azulejos de lado a lado. `offset` cambia con cuál empieza. */
export function tileStrip(ctx: Ctx, theme: Theme, x: number, y: number, width: number, size: number, offset = 0) {
  for (let i = 0; i * size < width - 1; i++) {
    within(ctx, x + i * size, y, size / 100, () => tile(ctx, theme.tiles[(i + offset) % theme.tiles.length]));
  }
}

export function awning(ctx: Ctx, width: number, height: number, stripes: number, color: string) {
  const w = width / stripes;
  for (let i = 0; i < stripes; i++) panel(ctx, i * w, 0, w, height, [0, 0, w / 2, w / 2], i % 2 === 0 ? color : COLOR.card);
}

/** Rayos de luz detrás de la frase, como en un cartel. */
export function rays(ctx: Ctx, cx: number, cy: number, color: string, count = 20) {
  const reach = 2200;
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count;
    const b = a + Math.PI / count;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + reach * Math.cos(a), cy + reach * Math.sin(a));
    ctx.lineTo(cx + reach * Math.cos(b), cy + reach * Math.sin(b));
    ctx.fill();
  }
}

/** La foto llena el espacio; lo que sobra se recorta parejo. */
export function coverPhoto(ctx: Ctx, photo: ImageBitmap, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / photo.width, h / photo.height);
  const [cw, ch] = [w / scale, h / scale];
  ctx.drawImage(photo, (photo.width - cw) / 2, (photo.height - ch) / 2, cw, ch, x, y, w, h);
}

/** Timbre postal con la foto recortada al centro; sin foto, una taza. */
export function stamp(ctx: Ctx, theme: Theme, photo: ImageBitmap | null, x: number, y: number, w: number, h: number) {
  const r = 13;
  const path = new Path2D();
  const notch = (cx: number, cy: number, start: number) => path.arc(cx, cy, r, start, start + Math.PI, true);
  const [nx, ny] = [Math.round(w / 40), Math.round(h / 40)];
  const [sx, sy] = [w / nx, h / ny];
  path.moveTo(x, y);
  for (let i = 0; i < nx; i++) notch(x + (i + 0.5) * sx, y, Math.PI);
  path.lineTo(x + w, y);
  for (let i = 0; i < ny; i++) notch(x + w, y + (i + 0.5) * sy, -Math.PI / 2);
  path.lineTo(x + w, y + h);
  for (let i = nx - 1; i >= 0; i--) notch(x + (i + 0.5) * sx, y + h, 0);
  path.lineTo(x, y + h);
  for (let i = ny - 1; i >= 0; i--) notch(x, y + (i + 0.5) * sy, Math.PI / 2);
  path.closePath();

  ctx.save();
  ctx.shadowColor = "rgb(47 69 53 / 0.18)";
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = COLOR.card;
  ctx.fill(path);
  ctx.restore();

  const m = 34;
  const [ix, iy, iw, ih] = [x + m, y + m, w - m * 2, h - m * 2];
  if (photo) {
    coverPhoto(ctx, photo, ix, iy, iw, ih);
    return;
  }
  ctx.fillStyle = theme.leaf;
  ctx.fillRect(ix, iy, iw, ih);
  const mugHeight = ih * 0.8;
  mug(ctx, theme, ix + iw / 2 - mugHeight * 0.44, iy + ih * 0.08, mugHeight);
}

/** Sello redondo de correo. */
export function postmark(ctx: Ctx, cx: number, cy: number, size: number, color: string, degrees: number) {
  within(ctx, cx, cy, size / 200, () => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.stroke();
    heart(ctx, 0, 0, 3.2, color);
    circleText(ctx, "MATCHAMOROS • MATAMOROS, TAMPS. • ", 74, color);
  }, degrees);
}

/** Letras alrededor de un círculo, repartidas para cerrar la vuelta. */
function circleText(ctx: Ctx, text: string, radius: number, color: string) {
  setFont(ctx, NUNITO(900), 20);
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const widths = [...text].map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0);
  let angle = -Math.PI / 2;
  [...text].forEach((c, i) => {
    const slice = (widths[i] / total) * Math.PI * 2;
    ctx.save();
    ctx.rotate(angle + slice / 2);
    ctx.fillText(c, 0, -radius);
    ctx.restore();
    angle += slice;
  });
  ctx.textAlign = "left";
}

/** Taza humeante con una banda de azulejos. `x`, `y`: esquina superior izquierda. */
export function mug(ctx: Ctx, theme: Theme, x: number, y: number, height: number) {
  within(ctx, x, y, height / 500, () => {
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const stroke = (d: string, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(new Path2D(d));
    };
    const handle = "M362 235c86-22 94 128-12 134";
    stroke("M150 130c-34-34 30-52 0-96M222 130c-34-40 34-62 0-112M294 130c-34-34 30-52 0-96", theme.forest, 13);
    stroke(handle, theme.forest, 42);
    stroke(handle, COLOR.card, 17);
    const body = new Path2D("M80 178H360L350 400c-4 50-40 74-80 74H170c-40 0-76-24-80-74Z");
    ctx.fillStyle = COLOR.card;
    ctx.fill(body);
    ctx.save();
    ctx.clip(body);
    for (let i = 0; i < 4; i++) {
      const [design] = theme.tiles[i];
      const [shape, detail] = i % 2 === 0 ? [theme.clayText, theme.forest] : [theme.forest, theme.clay];
      within(ctx, 80 + i * 70, 262, 0.7, () => tile(ctx, [design, COLOR.card, shape, detail], false));
    }
    ctx.restore();
    ctx.strokeStyle = theme.forest;
    ctx.lineWidth = 13;
    ctx.stroke(body);
    ctx.beginPath();
    ctx.ellipse(220, 180, 140, 27, 0, 0, Math.PI * 2);
    ctx.fillStyle = COLOR.bean;
    ctx.fill();
    ctx.stroke();
  });
}
