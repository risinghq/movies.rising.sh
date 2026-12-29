import { proxiedImage, type TmdbImageSize } from "@/shared/tmdb-image";
import { type StoryScene, type StorySlide, wordLines, wordScale } from "./story";
import { formatNumber } from "./format";
import { peakLabel, peaksOf } from "./peaks";

export type ShareInks = { paper: string; ink: string };

type Painter = CanvasRenderingContext2D;
type Box = { x: number; y: number; width: number; height: number };
type SceneOf<Kind extends StoryScene["kind"]> = Extract<StoryScene, { kind: Kind }>;

// 9:16 fits an Instagram story, a WhatsApp status and a phone lock screen.
const WIDTH = 1080;
const HEIGHT = 1920;
const PAD = 84;
const INNER = WIDTH - PAD * 2;
/** An app draws its own controls over the top and the foot of a story. */
const TOP = 220;
const FOOTER_Y = HEIGHT - 130;
const WORDS_END = FOOTER_Y - 110;
const UPRIGHT_PICTURE: Box = { x: 0, y: 0, width: WIDTH, height: WIDTH * 1.5 };

const FONT = '"Geist Mono Variable", ui-monospace, monospace';
/** A letter of the mono face is this part of its size wide. */
const LETTER = 0.6;
const SHORT_TITLE = 22;
const LONG_TITLE_SIZE = 88;

function setFont(ctx: Painter, size: number, weight = 400) {
  ctx.font = `${weight} ${Math.round(size)}px ${FONT}`;
}

// The CDN sends no CORS headers, so a canvas takes its pictures through the site.
function loadImage(path: string | null, size: TmdbImageSize): Promise<HTMLImageElement | null> {
  if (!path) return Promise.resolve(null);
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = proxiedImage(path, size);
  });
}

/** Fills a box with an image and cuts what does not fit, mostly from the foot. */
function paintCover(ctx: Painter, image: HTMLImageElement, box: Box, radius = 0) {
  const scale = Math.max(box.width / image.width, box.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, box.width, box.height, radius);
  ctx.clip();
  ctx.drawImage(
    image,
    box.x - (width - box.width) / 2,
    box.y - (height - box.height) * 0.2,
    width,
    height,
  );
  ctx.restore();
}

function wrap(ctx: Painter, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";

  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

type TextBlock = { lines: string[]; size: number; weight: number; step: number };

function textBlock(ctx: Painter, text: string, size: number, weight: number): TextBlock {
  setFont(ctx, size, weight);
  return { lines: wrap(ctx, text, INNER), size, weight, step: size * (weight > 400 ? 1.08 : 1.45) };
}

function blockHeight({ lines, step }: TextBlock): number {
  return lines.length * step;
}

/** Paints a block from its top edge and returns where it ends. */
function paintBlock(ctx: Painter, block: TextBlock, y: number): number {
  setFont(ctx, block.size, block.weight);
  block.lines.forEach((line, row) => {
    ctx.fillText(line, PAD, y + row * block.step + block.size * 0.8, INNER);
  });
  return y + blockHeight(block);
}

function titleSize(title: string): number {
  if (title.length > SHORT_TITLE) return LONG_TITLE_SIZE;
  const longestWord = Math.max(...title.split(" ").map((word) => word.length));
  return Math.min(150, INNER / (longestWord * LETTER));
}

/** Here something else on the card is the largest thing. */
const QUIET_TITLE: StoryScene["kind"][] = ["figure", "words", "podium", "recap"];

function wordsOf(ctx: Painter, { lead, title, caption, scene }: StorySlide): TextBlock[] {
  const size = QUIET_TITLE.includes(scene.kind) ? LONG_TITLE_SIZE : titleSize(title);
  const blocks = [textBlock(ctx, title, size, 700)];
  // The number of a figure stands between its lead and its title.
  if (lead && scene.kind !== "figure") blocks.unshift(textBlock(ctx, lead, 48, 400));
  if (caption) blocks.push(textBlock(ctx, caption, 44, 400));
  return blocks;
}

const BLOCK_GAP = 36;

function wordsHeight(blocks: TextBlock[]): number {
  return blocks.reduce((sum, block) => sum + blockHeight(block) + BLOCK_GAP, -BLOCK_GAP);
}

function paintWords(ctx: Painter, blocks: TextBlock[], top: number): number {
  return blocks.reduce((y, block) => paintBlock(ctx, block, y) + BLOCK_GAP, top);
}

function paintShade(ctx: Painter, paper: string, from: number) {
  const shade = ctx.createLinearGradient(0, from, 0, HEIGHT);
  shade.addColorStop(0, "transparent");
  shade.addColorStop(0.6, paper);
  shade.addColorStop(1, paper);
  ctx.fillStyle = shade;
  ctx.fillRect(0, from, WIDTH, HEIGHT - from);
}

/** A poster or a portrait, whole, from the top edge. */
async function paintPicture(ctx: Painter, path: string | null, size: TmdbImageSize) {
  const image = await loadImage(path, size);
  if (image) paintCover(ctx, image, UPRIGHT_PICTURE);
}

/** One digit cut from a poster. It needs a canvas of its own, or it would cut its neighbours. */
function paintDigit(ctx: Painter, digit: string, poster: HTMLImageElement | null, box: Box) {
  const cutout = document.createElement("canvas");
  cutout.width = box.width;
  cutout.height = box.height;

  const cut = cutout.getContext("2d")!;
  const size = box.width / LETTER;
  setFont(cut, size, 900);
  cut.fillStyle = ctx.fillStyle;
  cut.fillText(digit, 0, box.height * 0.96);
  cut.globalCompositeOperation = "source-atop";
  if (poster) paintCover(cut, poster, { x: 0, y: 0, width: box.width, height: box.height });

  ctx.drawImage(cutout, box.x, box.y);
}

/** The year in one row across the card. Returns where it ends. */
async function paintYear(
  ctx: Painter,
  { posters, year }: SceneOf<"recap">,
  top: number,
): Promise<number> {
  const digits = String(year).split("");
  const images = await Promise.all(
    digits.map((_, index) => loadImage(posters[index % posters.length] ?? null, "w500")),
  );

  const width = INNER / digits.length;
  const height = (width / LETTER) * 0.78;
  digits.forEach((digit, index) => {
    const box = { x: PAD + index * width, y: top, width, height };
    paintDigit(ctx, digit, images[index] ?? null, box);
  });
  return top + height;
}

async function paintRecap(ctx: Painter, scene: SceneOf<"recap">, box: Box) {
  const top = (await paintYear(ctx, scene, box.y)) + 70;
  const step = Math.min(120, (box.y + box.height - top) / scene.rows.length);

  scene.rows.forEach(({ label, value }, index) => {
    const y = top + index * step;
    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillRect(box.x, y, box.width, 2);
    ctx.globalAlpha = 0.75;
    setFont(ctx, 36);
    ctx.fillText(label, box.x, y + step * 0.65);
    ctx.restore();

    setFont(ctx, 44, 700);
    ctx.fillText(value, box.x + 250, y + step * 0.65, box.width - 250);
  });
}

async function paintPodium(ctx: Painter, { ranks }: SceneOf<"podium">, box: Box) {
  const [first, ...others] = await Promise.all(
    ranks.map(({ film }) => loadImage(film.posterPath, "w780")),
  );
  const listHeight = ranks.length * 90;
  const height = Math.min(box.height - listHeight - 60, 1000);
  const middle = { x: box.x + box.width / 2, y: box.y + height / 2 };

  const paintCard = (image: HTMLImageElement | null | undefined, side: number) => {
    const scale = side === 0 ? 1 : 0.8;
    const card = { width: ((height * 2) / 3) * scale, height: height * scale };
    ctx.save();
    ctx.translate(middle.x + side * card.width * 0.42, middle.y);
    ctx.rotate(side * 0.14);
    if (image) paintCover(ctx, image, { x: -card.width / 2, y: -card.height / 2, ...card }, 24);
    ctx.restore();
  };
  paintCard(others[1], -1);
  paintCard(others[0], 1);
  paintCard(first, 0);

  ranks.forEach(({ film, score }, index) => {
    const baseline = box.y + box.height - listHeight + (index + 0.7) * 90;
    setFont(ctx, index === 0 ? 52 : 42, index === 0 ? 700 : 400);
    ctx.fillText(String(index + 1), box.x, baseline);
    ctx.fillText(film.title, box.x + 70, baseline, box.width - 210);
    ctx.textAlign = "right";
    ctx.fillText(String(score), box.x + box.width, baseline);
    ctx.textAlign = "left";
  });
}

function paintFigure(ctx: Painter, { figure }: SceneOf<"figure">, end: number) {
  const text = formatNumber(figure);
  setFont(ctx, Math.min(INNER / (text.length * LETTER), 900), 800);
  ctx.fillText(text, PAD, end - 100, INNER);
}

async function paintColumns(ctx: Painter, { columns }: SceneOf<"columns">, box: Box) {
  const images = await Promise.all(
    columns.map(({ film }) => loadImage(film.backdropPath ?? film.posterPath, "w780")),
  );
  const step = box.height / columns.length;

  columns.forEach(({ film, value, share }, index) => {
    const y = box.y + index * step;
    const bar = { x: box.x, y, width: Math.max(120, box.width * share), height: step - 84 };
    const image = images[index];
    if (image) paintCover(ctx, image, bar, 20);
    else ctx.fillRect(bar.x, bar.y, bar.width, bar.height);

    const baseline = y + step - 34;
    setFont(ctx, 36);
    ctx.fillText(film.title, box.x, baseline, box.width - 200);
    setFont(ctx, 36, 700);
    ctx.textAlign = "right";
    ctx.fillText(value, box.x + box.width, baseline);
    ctx.textAlign = "left";
  });
}

/** The genres stand on the foot of the box. Returns where the first one starts. */
function paintGenres(ctx: Painter, { words }: SceneOf<"words">, box: Box): number {
  const rows = words.flatMap((word) => {
    const lines = wordLines(word);
    return lines.map((text, index) => ({
      text,
      scale: wordScale(word),
      value: index === lines.length - 1 ? word.value : "",
    }));
  });
  const widest = Math.max(...rows.map(({ text, scale }) => text.length * scale));
  const stacked = rows.reduce((sum, { scale }) => sum + scale, 0);
  const unit = Math.min((box.width - 130) / (widest * LETTER), box.height / stacked);

  const top = box.y + box.height - stacked * unit;
  let baseline = top;
  for (const { text, scale, value } of rows) {
    const size = unit * scale;
    baseline += size;
    setFont(ctx, size, 800);
    ctx.fillText(text, box.x, baseline);
    const end = box.x + ctx.measureText(text).width;
    setFont(ctx, 34);
    ctx.fillText(value, end + 24, baseline);
  }
  return top;
}

function paintBars(ctx: Painter, { buckets, unit }: SceneOf<"bars">, box: Box) {
  const highest = Math.max(1, ...buckets.map(({ count }) => count));
  const peaks = peaksOf(buckets);
  const step = box.width / buckets.length;
  const floor = box.y + box.height - 70;
  const tallest = box.height - 150;

  ctx.save();
  ctx.textAlign = "center";
  buckets.forEach(({ label, count }, index) => {
    const isPeak = peaks.includes(index);
    const height = Math.max(4, (count / highest) * tallest);
    const x = box.x + index * step;

    ctx.globalAlpha = isPeak ? 1 : 0.3;
    ctx.beginPath();
    ctx.roundRect(x + 6, floor - height, step - 12, height, 12);
    ctx.fill();

    ctx.globalAlpha = 1;
    setFont(ctx, 32, isPeak ? 700 : 400);
    ctx.fillText(label, x + step / 2, floor + 54);
    if (isPeak) {
      ctx.fillText(peakLabel(count, unit, peaks.length), x + step / 2, floor - height - 24);
    }
  });
  ctx.restore();
}

async function paintPosters(ctx: Painter, { posters }: SceneOf<"posters">, box: Box) {
  const loaded = await Promise.all(posters.map((path) => loadImage(path, "w342")));
  const images = loaded.filter((image) => image !== null);
  const gap = 24;
  const columns = Math.min(3, images.length);
  const rows = Math.ceil(images.length / 3);
  if (rows === 0) return;

  const byWidth = (box.width - gap * (columns - 1)) / columns;
  const byHeight = (((box.height - gap * (rows - 1)) / rows) * 2) / 3;
  const width = Math.min(byWidth, byHeight);
  const height = width * 1.5;
  const top = box.y + box.height - rows * height - (rows - 1) * gap;
  images.forEach((image, index) => {
    const x = box.x + (index % 3) * (width + gap);
    const y = top + Math.floor(index / 3) * (height + gap);
    paintCover(ctx, image, { x, y, width, height }, 20);
  });
}

/** What lies behind the words, or over them. */
async function paintAbove(ctx: Painter, scene: StoryScene, inks: ShareInks, end: number) {
  if (scene.kind === "film") {
    const { posterPath, backdropPath } = scene.film;
    await paintPicture(ctx, posterPath ?? backdropPath, "w780");
  }
  if (scene.kind === "person") {
    await paintPicture(ctx, scene.profilePath ?? scene.films[0]?.posterPath ?? null, "h632");
  }
  if (scene.kind === "film" || scene.kind === "person") paintShade(ctx, inks.paper, HEIGHT * 0.35);
  if (scene.kind === "figure") paintFigure(ctx, scene, end);
}

async function paintBelow(ctx: Painter, scene: StoryScene, box: Box) {
  if (scene.kind === "columns") await paintColumns(ctx, scene, box);
  if (scene.kind === "bars") paintBars(ctx, scene, box);
  if (scene.kind === "posters") await paintPosters(ctx, scene, box);
  if (scene.kind === "podium") await paintPodium(ctx, scene, box);
  if (scene.kind === "recap") await paintRecap(ctx, scene, box);
}

const WORDS_LAST: StoryScene["kind"][] = ["film", "person", "figure"];

/** Paints a slide of the story from the same data the page shows, so the two cannot disagree. */
export async function paintShareCard(
  canvas: HTMLCanvasElement,
  slide: StorySlide,
  inks: ShareInks,
  footer: string,
): Promise<void> {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = inks.paper;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = inks.ink;

  const words = wordsOf(ctx, slide);
  if (slide.scene.kind === "words") {
    const y = TOP + wordsHeight(words) + 40;
    const box = { x: PAD, y, width: INNER, height: WORDS_END - y };
    const top = paintGenres(ctx, slide.scene, box);
    paintWords(ctx, words, top - wordsHeight(words) - 40);
  } else if (WORDS_LAST.includes(slide.scene.kind)) {
    const top = WORDS_END - wordsHeight(words);
    await paintAbove(ctx, slide.scene, inks, top);
    ctx.fillStyle = inks.ink;
    paintWords(ctx, words, top);
  } else {
    const y = paintWords(ctx, words, TOP) + 40;
    await paintBelow(ctx, slide.scene, { x: PAD, y, width: INNER, height: WORDS_END - y });
  }

  setFont(ctx, 32);
  ctx.fillText(footer, PAD, FOOTER_Y, INNER);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
