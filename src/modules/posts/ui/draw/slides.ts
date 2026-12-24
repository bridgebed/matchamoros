import { FORMAT_SIZE, type PostFormat, type Slide } from "../../domain/content";
import { awning, circle, coverPhoto, dashedLine, mug, panel, postmark, rays, stamp, tileStrip } from "./ornaments";
import { drawStack, stackHeight, textBlock, type TextBlock, type TextOptions } from "./text";
import { COLOR, HAND, NUNITO, type Extrude, type Lettering, type Theme } from "./theme";

export interface PostAssets {
  photo: ImageBitmap | null;
  logo: ImageBitmap | null;
  /** Quién firma: @matchamoros o la cafetería. */
  author: string;
  /** Lo que va arriba de la firma en la nota. */
  byline: string;
}

/** Todo lo que un dibujo necesita, para no pasar seis parámetros a cada función. */
interface Scene extends PostAssets {
  ctx: CanvasRenderingContext2D;
  theme: Theme;
  width: number;
  height: number;
}

const MARGIN = 72;
const INNER = 1080 - MARGIN * 2;

/** Dibuja una imagen completa en el lienzo. */
export function drawSlide(canvas: HTMLCanvasElement, slide: Slide, format: PostFormat, theme: Theme, assets: PostAssets) {
  const { width, height } = FORMAT_SIZE[format];
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Este navegador no pudo crear la imagen");
  const scene: Scene = { ctx, theme, width, height, ...assets };
  if (slide.kind === "cover") drawCover(scene, slide);
  else if (slide.kind === "facts") drawFacts(scene, slide);
  else if (slide.kind === "note") drawNote(scene, slide);
  else if (slide.kind === "closing") drawClosing(scene, slide);
  else if (slide.kind === "announcement") drawAnnouncement(scene, slide);
  else if (slide.kind === "story") drawStory(scene, slide);
  else drawList(scene, slide);
}

type SlideOf<K extends Slide["kind"]> = Extract<Slide, { kind: K }>;

const text = ({ ctx }: Scene, value: string, lettering: Lettering, options: Partial<TextOptions> & { size: number; color: string }) =>
  textBlock(ctx, value, lettering, { width: INNER, ...options });

/** Título grande: sombra suave en el día a día, rótulo pintado en ocasiones especiales. */
function title(scene: Scene, value: string, options: { size: number; specialSize: number; maxLines?: number; on?: string; color?: string; ink?: string; width?: number; align?: "center"; onPhoto?: boolean }) {
  const { theme } = scene;
  const { size, specialSize, on = COLOR.paper, color, ink, onPhoto, ...box } = options;
  const extrude: Extrude[] = theme.special
    ? [{ color: on, from: 1, to: 5 }, { color: ink ?? theme.forest, from: 6, to: 14 }]
    : [{ color: onPhoto ? theme.forest : COLOR.peach, from: 1, to: 6 }];
  return text(scene, value, theme.display, {
    maxLines: 2,
    balance: true,
    ...box,
    size: theme.special ? specialSize : size,
    color: theme.special ? (color ?? theme.clay) : onPhoto ? COLOR.card : theme.forest,
    extrude,
  });
}

function fill({ ctx, width, height }: Scene, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, width, height);
}

/** Azulejos al pie. Devuelve dónde empiezan. */
function floor(scene: Scene, offset = 0) {
  const y = scene.height - scene.theme.tileSize;
  tileStrip(scene.ctx, scene.theme, 0, y, scene.width, scene.theme.tileSize, offset);
  return y;
}

/** Logo y firma, al centro o pegado a un lado. */
function signature(scene: Scene, y: number, options: { side?: "left" | "right"; color?: string } = {}) {
  const { ctx, logo, author, width } = scene;
  const { side, color = COLOR.ink } = options;
  const handle = text(scene, author, NUNITO(800), { size: 38, color, width: 640, maxLines: 1 });
  const room = logo ? 108 : 0;
  const total = room + handle.width;
  const x = side === "left" ? MARGIN : side === "right" ? width - MARGIN - total : (width - total) / 2;
  if (logo) {
    // El archivo trae esquinas de fondo: se recorta en círculo.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + 44, y + 44, 43, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logo, x, y, 88, 88);
    ctx.restore();
  }
  handle.draw(x + room, y + (88 - handle.height) / 2);
}

/** Invitación y un hueco libre para el sticker de enlace, que solo se puede poner desde Instagram. */
function linkSpot(scene: Scene, y: number, color = scene.theme.special ? COLOR.ink : scene.theme.forest) {
  const { ctx, width } = scene;
  const label = text(scene, "Mira los datos en vivo", NUNITO(800), { size: 40, color, align: "center" });
  label.draw(MARGIN, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(new Path2D(`M${width / 2 - 18} ${y + 68}l18 16 18-16`));
}

function drawCover(scene: Scene, slide: SlideOf<"cover">) {
  const { ctx, theme, photo } = scene;
  fill(scene, COLOR.paper);
  const bottom = floor(scene) - 50;
  const name = title(scene, slide.title, { size: 122, specialSize: 190 });
  const line = (value: string, size: number, color: string) => text(scene, value, NUNITO(800), { size, color, maxLines: 1 });
  const blocks = theme.special
    ? [
        ...(slide.tagline ? [text(scene, slide.tagline, theme.accent, { size: 58, color: theme.forest, maxLines: 1, width: 700 }), 16] : []),
        name,
        24,
        line(`${slide.eyebrow}, ${slide.place}`, 36, COLOR.ink),
      ]
    : [
        line(slide.eyebrow, 38, theme.clayText),
        12,
        name,
        16,
        line([slide.tagline, slide.place].filter(Boolean).join(", "), 44, COLOR.ink),
      ];
  const top = bottom - stackHeight(blocks);
  const stampBottom = top - 48;
  stamp(ctx, theme, photo, MARGIN, 64, INNER, stampBottom - 64);
  postmark(ctx, 905, stampBottom - 10, theme.special ? 240 : 210, theme.special ? theme.clay : theme.clayText, 12);
  drawStack(blocks, MARGIN, top);
}

function drawFacts(scene: Scene, slide: SlideOf<"facts">) {
  const { ctx, theme } = scene;
  const background = theme.special ? theme.forest : theme.leaf;
  const [x, width, cut] = [124, 832, 1006];
  fill(scene, background);
  panel(ctx, MARGIN, MARGIN, INNER, 1206, 48, COLOR.card);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(MARGIN, MARGIN, INNER, 1206, 48);
  ctx.clip();
  if (theme.special) panel(ctx, MARGIN, MARGIN, INNER, 230, 0, theme.clay);
  else tileStrip(ctx, theme, MARGIN, MARGIN, INNER, INNER / 12);
  ctx.restore();

  const heading = title(scene, "Lo esencial", { size: 100, specialSize: 140, width, on: theme.clay, color: COLOR.card, ink: COLOR.maroon });
  heading.draw(x, theme.special ? MARGIN + (230 - heading.height) / 2 : 192);
  const start = theme.special ? 338 : 192 + heading.height + 28;

  // Con horarios largos, todo se encoge parejo hasta caber arriba del corte del boleto.
  const layout = (scale: number) =>
    slide.rows.map((row) => [
      text(scene, row.label, NUNITO(800), { size: 32 * scale, color: theme.clayText, width }),
      4,
      text(scene, row.text, NUNITO(800), { size: 44 * scale, minSize: 44 * scale, color: COLOR.ink, width, maxLines: 7 }),
    ]);
  const gap = 28;
  const total = (rows: ReturnType<typeof layout>) => rows.reduce((sum, r) => sum + stackHeight(r), 0) + gap * 2 * (rows.length - 1);
  let scale = 1;
  let rows = layout(scale);
  while (total(rows) > cut - 40 - start && scale > 0.55) rows = layout((scale -= 0.05));
  let y = start;
  rows.forEach((row, i) => {
    y = drawStack(row, x, y) + gap;
    if (i < rows.length - 1) dashedLine(ctx, x, y, width, COLOR.latte);
    y += gap;
  });

  dashedLine(ctx, 116, cut, 848, theme.forest, 5);
  circle(ctx, MARGIN, cut, 30, background);
  circle(ctx, MARGIN + INNER, cut, 30, background);
  const stub = [
    text(scene, slide.stub, theme.accent, { size: 54, color: theme.forest, width: 580, maxLines: 2, balance: true }),
    ...(slide.detail ? [12, text(scene, slide.detail, NUNITO(800), { size: 36, color: COLOR.ink, width: 580 })] : []),
  ];
  drawStack(stub, x, cut + (1278 - cut - stackHeight(stub)) / 2);
  postmark(ctx, 860, 1142, 185, theme.special ? theme.clay : theme.clayText, -10);
}

function drawNote(scene: Scene, slide: SlideOf<"note">) {
  const { ctx, theme, byline } = scene;
  const background = theme.special ? COLOR.mustard : COLOR.butter;
  fill(scene, background);
  mug(ctx, theme, 530, 760, 500);
  const heading = title(scene, slide.title, { size: 116, specialSize: 165, on: background, color: COLOR.card });
  const top = 64 + heading.height + 44;
  heading.draw(MARGIN, 64);
  const lines = (size: number) =>
    text(scene, slide.body, HAND, { size, minSize: size, color: COLOR.ink, width: 860 });
  let size = 84;
  let note = lines(size);
  while (note.height > 770 - top && size > 40) note = lines((size -= 2));
  // Una nota que ni así cabe termina con "…" en lugar de encimarse con la taza.
  if (note.height > 770 - top) {
    note = text(scene, slide.body, HAND, { size, minSize: size, color: COLOR.ink, width: 860, maxLines: Math.floor((770 - top) / (size * HAND.lineHeight)) });
  }
  note.draw(MARGIN, top);
  text(scene, byline, NUNITO(800), { size: 36, color: theme.special ? COLOR.ink : theme.clayText }).draw(MARGIN, 1126);
  signature(scene, 1190, { side: "left" });
}

function drawClosing(scene: Scene, slide: SlideOf<"closing">) {
  const { ctx, theme } = scene;
  const { special } = theme;
  const onDark = !special;
  fill(scene, special ? COLOR.paper : theme.forest);
  floor(scene, special ? 5 : 3);
  if (special) tileStrip(ctx, theme, 0, 0, scene.width, theme.tileSize, 3);

  const [x, y, w, h] = [120, special ? 400 : 385, 840, 340];
  const nail = y - 230;
  ctx.strokeStyle = special ? theme.forest : theme.leaf;
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.stroke(new Path2D(`M270 ${y + 10} 540 ${nail} 810 ${y + 10}`));
  circle(ctx, 540, nail, 21, theme.clay);
  panel(ctx, x, y, w, h, 56, special ? theme.forest : COLOR.card);
  ctx.strokeStyle = special ? COLOR.card : theme.clay;
  ctx.lineWidth = special ? 10 : 6;
  ctx.beginPath();
  ctx.roundRect(x + 22, y + 22, w - 44, h - 44, 38);
  ctx.stroke();
  const sign = title(scene, slide.sign, { size: 150, specialSize: 180, maxLines: 1, width: w - 100, align: "center", on: theme.forest, color: COLOR.card, ink: theme.clay });
  sign.draw(x + 50, y + (h - sign.height) / 2);

  const color = onDark ? COLOR.card : COLOR.ink;
  const bottom = drawStack(
    [
      text(scene, slide.title, theme.accent, { size: 72, color: onDark ? COLOR.card : theme.clayText, align: "center" }),
      20,
      text(scene, slide.body, NUNITO(700, 1.35), { size: 42, color, align: "center", maxLines: 3 }),
    ],
    MARGIN,
    y + h + 62,
  );
  signature(scene, bottom + 50, { color });
}

/** Tarjeta con lo que se anuncia. `scale` la encoge pareja cuando trae muchos renglones. */
function announcementCard(scene: Scene, slide: SlideOf<"announcement">, scale: number) {
  const { ctx, theme } = scene;
  const w = 900;
  const inner = w - 100;
  const [main, detail] = theme.special ? [COLOR.card, COLOR.card] : [theme.clayText, COLOR.ink];
  const gap = 26 * scale;
  const line = (value: string) => text(scene, value, NUNITO(800), { size: 42 * scale, color: detail, width: inner, align: "center", maxLines: 2 });
  const groups: (TextBlock | number)[][] = [];
  if (slide.title) {
    // Con renglones, el título solo es el motivo: mandan los datos.
    groups.push([text(scene, slide.title, theme.accent, { size: (slide.rows.length > 2 ? 60 : slide.rows.length ? 76 : 98) * scale, color: main, width: inner, align: "center", maxLines: 3, balance: true })]);
  }
  if (slide.rows.length === 1) {
    const [row] = slide.rows;
    const hours = text(scene, row.text, NUNITO(900), { size: 68 * scale, color: detail, width: inner, align: "center" });
    groups.push([text(scene, row.label, NUNITO(800), { size: 50 * scale, color: detail, width: inner, align: "center" }), hours]);
  } else if (slide.rows.length) {
    groups.push(slide.rows.flatMap((row, i) => [...(i ? [14 * scale] : []), dataRow(scene, row, inner, 42 * scale, detail)]));
  }
  groups.push([line(slide.where), ...(slide.detail ? [8, line(slide.detail)] : [])]);
  const blocks = groups.flatMap((group, i) => (i ? [gap, ...group] : group));
  const height = stackHeight(blocks) + 116 * scale;
  return {
    height,
    draw(y: number) {
      panel(ctx, (scene.width - w) / 2, y, w, height, 48, theme.special ? theme.forest : COLOR.card);
      drawStack(blocks, (scene.width - inner) / 2, y + 58 * scale);
    },
  };
}

/** Día o producto a la izquierda; sus horas o su precio a la derecha. */
function dataRow(scene: Scene, row: { label: string; text: string }, width: number, size: number, color: string): TextBlock {
  const hours = text(scene, row.text, NUNITO(900), { size, color, width: width * 0.6 });
  const label = text(scene, row.label, NUNITO(800), { size, color, width: width - hours.width - 30, maxLines: 2 });
  return {
    width,
    height: Math.max(label.height, hours.height),
    draw(x, y) {
      label.draw(x, y);
      hours.draw(x + width - hours.width, y);
    },
  };
}

function drawAnnouncement(scene: Scene, slide: SlideOf<"announcement">) {
  const { ctx, theme, width, height, photo } = scene;
  const story = height > 1350;
  fill(scene, theme.ground);
  if (photo) {
    coverPhoto(ctx, photo, 0, 0, width, height);
    // Velo oscuro: la frase y la firma se leen sobre cualquier foto.
    fill(scene, "rgb(25 35 28 / 0.5)");
  } else if (theme.special) rays(ctx, width / 2, story ? 860 : 620, COLOR.mustardLight);
  const canopy = story ? 210 : 140;
  awning(ctx, width, canopy, theme.special ? 9 : 12, theme.forest);
  const ground = floor(scene, 2);

  // Una frase larga va en dos renglones más chicos; con muchos datos cede el espacio y va en uno.
  const crowded = slide.rows.length > 2;
  const long = !crowded && slide.hook.length > 12;
  const [size, specialSize] = long ? (story ? [150, 200] : [132, 172]) : story ? [210, 290] : [180, 230];
  const tones = photo ? { on: theme.forest, color: COLOR.card, ink: theme.clay, onPhoto: true } : { on: COLOR.card };
  const hook = title(scene, slide.hook, { size, specialSize, maxLines: long ? 2 : 1, align: "center", ...tones });
  const gap = theme.special && !crowded ? 70 : 50;
  // En la historia manda la zona que Instagram no tapa; en el post, el espacio entre el toldo y los azulejos.
  const after = story ? 368 : 132;
  const room = (story ? 1700 - 300 : ground - canopy - 60) - hook.height - gap - after;
  let scale = 1;
  let card = announcementCard(scene, slide, scale);
  while (card.height > room && scale > 0.5) card = announcementCard(scene, slide, (scale -= 0.05));

  const total = hook.height + gap + card.height + after;
  const top = story ? Math.max(300, Math.min(390, 1700 - total)) : canopy + (ground - canopy - total) / 2;
  ctx.save();
  if (theme.special) {
    ctx.translate(width / 2, top + hook.height / 2);
    ctx.rotate((-4 * Math.PI) / 180);
    ctx.translate(-width / 2, -(top + hook.height / 2));
  }
  hook.draw(MARGIN, top);
  ctx.restore();

  const cardTop = top + hook.height + gap;
  card.draw(cardTop);
  const end = cardTop + card.height;
  const color = photo ? COLOR.card : undefined;
  if (!story) return void signature(scene, end + 44, { color });
  linkSpot(scene, end + 50, color);
  signature(scene, end + 280, { color });
}

function drawStory(scene: Scene, slide: SlideOf<"story">) {
  const { ctx, theme, photo, width } = scene;
  fill(scene, COLOR.paper);
  awning(ctx, width, 190, theme.special ? 9 : 12, theme.special ? theme.clay : theme.forest);
  floor(scene, 2);
  // Instagram tapa unos 250 px arriba y 340 abajo: ahí solo va adorno.
  const blocks = [
    title(scene, slide.title, { size: 122, specialSize: 180, align: "center" }),
    20,
    text(scene, slide.subtitle, theme.special ? theme.accent : NUNITO(800), { size: 46, color: COLOR.ink, align: "center", maxLines: 2 }),
  ];
  const textTop = 1210 - stackHeight(blocks);
  stamp(ctx, theme, photo, MARGIN, 270, INNER, textTop - 48 - 270);
  postmark(ctx, 905, textTop - 150, 220, theme.special ? theme.clay : theme.clayText, 12);
  drawStack(blocks, MARGIN, textTop);
  linkSpot(scene, 1250);
  signature(scene, 1480);
}

function drawList(scene: Scene, slide: SlideOf<"list">) {
  const { ctx, theme, width, height } = scene;
  const { special } = theme;
  const story = height > 1350;
  fill(scene, COLOR.paper);
  awning(ctx, width, story ? 190 : 120, special ? 9 : 12, theme.clay);
  if (story) floor(scene, 2);

  const heading = title(scene, slide.title, { size: 124, specialSize: 176 });
  const top = story ? 270 : 164;
  heading.draw(MARGIN, top);
  const start = top + heading.height + (special ? 34 : 40);
  const end = story ? 1210 : 1180;

  // Con pocas cafeterías los renglones no se estiran; con cinco se aprietan parejo.
  const pad = special ? 0 : 48;
  const count = Math.max(1, slide.rows.length);
  const rowHeight = Math.min(170, (end - start - (special ? 0 : 24)) / count);
  const scale = Math.min(1, rowHeight / 142);
  if (!special) panel(ctx, MARGIN, start, INNER, rowHeight * count + 24, 44, COLOR.card);
  slide.rows.forEach((row, i) => {
    const y = start + (special ? 0 : 12) + rowHeight * i;
    const value = text(scene, row.value, special ? theme.display : NUNITO(900), { size: 48 * scale, color: theme.clayText, width: 370, maxLines: 1 });
    const right = MARGIN + INNER - pad;
    const nameWidth = INNER - pad * 2 - (row.value ? value.width + 30 : 0);
    const lines = [
      text(scene, row.name, theme.display, { size: (special ? 60 : 50) * scale, color: theme.forest, width: nameWidth, maxLines: 1 }),
      2,
      text(scene, row.place, NUNITO(700), { size: 34 * scale, color: COLOR.ink, width: nameWidth, maxLines: 1 }),
    ];
    drawStack(lines, MARGIN + pad, y + (rowHeight - stackHeight(lines)) / 2);
    if (row.value) value.draw(right - value.width, y + (rowHeight - value.height) / 2);
    if (i < count - 1) dashedLine(ctx, MARGIN + pad, y + rowHeight, INNER - pad * 2, special ? theme.forest : COLOR.latte);
  });

  if (story) {
    linkSpot(scene, 1250);
    signature(scene, 1480);
    return;
  }
  const footer = text(scene, "Link en la bio", NUNITO(800), { size: 36, color: COLOR.ink });
  footer.draw(MARGIN, 1236 + (88 - footer.height) / 2);
  signature(scene, 1236, { side: "right" });
}
