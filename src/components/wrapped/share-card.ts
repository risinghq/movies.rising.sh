import { proxiedImage } from "@/shared/tmdb-image";
import type { StorySlide } from "./story";

// 9:16 fits an Instagram story, a WhatsApp status and a phone lock screen.
const WIDTH = 1080;
const HEIGHT = 1920;
const PAD = 96;
const FONT = "ui-monospace, SFMono-Regular, Menlo, monospace";

type Painter = CanvasRenderingContext2D;

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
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

function paintLines(ctx: Painter, lines: string[], x: number, y: number, step: number): number {
  lines.forEach((line, row) => ctx.fillText(line, x, y + row * step));
  return y + lines.length * step;
}

function paintBackdrop(ctx: Painter, tint: string) {
  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const top = ctx.createRadialGradient(WIDTH / 2, 380, 0, WIDTH / 2, 380, 900);
  top.addColorStop(0, `${tint}66`);
  top.addColorStop(1, `${tint}00`);
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function paintPoster(ctx: Painter, poster: HTMLImageElement, tint: string, y: number): number {
  const width = 420;
  const height = Math.round((poster.height / poster.width) * width);
  const x = (WIDTH - width) / 2;
  ctx.save();
  ctx.shadowColor = `${tint}99`;
  ctx.shadowBlur = 80;
  ctx.shadowOffsetY = 30;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 28);
  ctx.clip();
  ctx.drawImage(poster, x, y, width, height);
  ctx.restore();
  return y + height;
}

function paintBars(ctx: Painter, slide: StorySlide, tint: string, y: number) {
  if (slide.visual?.kind !== "histogram") return;
  const { buckets, peak } = slide.visual;
  const top = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const area = 360;
  const gap = 8;
  const bar = (WIDTH - PAD * 2 - gap * (buckets.length - 1)) / buckets.length;
  buckets.forEach((bucket, index) => {
    const height = bucket.count > 0 ? Math.max(10, (bucket.count / top) * area) : 0;
    ctx.fillStyle = tint;
    ctx.globalAlpha = index === peak ? 1 : 0.35;
    ctx.fillRect(PAD + index * (bar + gap), y + area - height, bar, height);
  });
  ctx.globalAlpha = 1;
}

function paintRows(ctx: Painter, slide: StorySlide, y: number) {
  if (slide.visual?.kind !== "ranking") return;
  slide.visual.rows.forEach((row, index) => {
    const top = y + index * 104;
    ctx.fillStyle = "rgb(255 255 255 / 0.1)";
    ctx.beginPath();
    ctx.roundRect(PAD, top, WIDTH - PAD * 2, 84, 20);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = `34px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(row.label, PAD + 32, top + 54, 560);
    ctx.fillStyle = "rgb(255 255 255 / 0.6)";
    ctx.textAlign = "right";
    ctx.fillText(row.value, WIDTH - PAD - 32, top + 54);
  });
}

// Draws one story slide as a shareable image. Titles, posters and bars come
// from the same slide data the page renders, so the two cannot disagree.
export async function paintShareCard(
  canvas: HTMLCanvasElement,
  slide: StorySlide,
  tint: string,
  footer: string,
): Promise<void> {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const posterPath = slide.visual?.kind === "poster" ? slide.visual.posterPath : null;
  const poster = posterPath ? await loadImage(proxiedImage(posterPath, "w500")) : null;

  paintBackdrop(ctx, tint);
  ctx.textAlign = "center";

  ctx.fillStyle = tint;
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText(slide.eyebrow.toUpperCase(), WIDTH / 2, 220);

  let y = 300;
  if (poster) y = paintPoster(ctx, poster, tint, y) + 90;
  else y = 560;

  ctx.fillStyle = "#fff";
  ctx.font = `bold 84px ${FONT}`;
  y = paintLines(ctx, wrap(ctx, slide.title, WIDTH - PAD * 2), WIDTH / 2, y, 104);

  if (slide.caption) {
    ctx.fillStyle = "rgb(255 255 255 / 0.7)";
    ctx.font = `40px ${FONT}`;
    y = paintLines(ctx, wrap(ctx, slide.caption, WIDTH - PAD * 2), WIDTH / 2, y + 24, 56);
  }

  paintBars(ctx, slide, tint, y + 80);
  paintRows(ctx, slide, y + 60);

  ctx.textAlign = "center";
  ctx.fillStyle = "rgb(255 255 255 / 0.5)";
  ctx.font = `32px ${FONT}`;
  ctx.fillText(footer, WIDTH / 2, HEIGHT - 110);
}

export function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
