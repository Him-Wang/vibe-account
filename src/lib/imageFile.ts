/**
 * File → data URL helpers.
 *
 * Anything we persist must be a data URL: a `blob:` URL only lives as long as
 * the page that created it, so storing one in localStorage produces a record
 * that silently renders as a grey box after the next reload. Photos also get
 * downscaled here, because a 4MB camera JPEG as base64 would eat most of the
 * ~5MB localStorage budget on its own.
 */

export interface ReadImageOptions {
  /** Longest edge in CSS pixels. */
  maxSize?: number;
  /** JPEG quality, 0–1. */
  quality?: number;
  /** Keep transparency (PNG) instead of flattening to JPEG. */
  keepAlpha?: boolean;
}

const DEFAULT_MAX = 900;
const DEFAULT_QUALITY = 0.85;

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("这张图片没读出来，换一张试试"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("这张图片解不开，换一张试试"));
    img.src = src;
  });
}

/** Downscale an already-loaded data URL. */
export async function shrinkDataUrl(dataUrl: string, options: ReadImageOptions = {}): Promise<string> {
  const maxSize = options.maxSize ?? DEFAULT_MAX;
  const quality = options.quality ?? DEFAULT_QUALITY;
  if (!dataUrl.startsWith("data:image/")) return dataUrl;

  const img = await loadImage(dataUrl).catch(() => null);
  if (!img) return dataUrl;
  const longest = Math.max(img.naturalWidth, img.naturalHeight);
  if (longest <= maxSize) return dataUrl;

  const scale = maxSize / longest;
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  if (!options.keepAlpha) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
  }
  ctx.drawImage(img, 0, 0, w, h);
  return options.keepAlpha
    ? canvas.toDataURL("image/png")
    : canvas.toDataURL("image/jpeg", quality);
}

/** Read a picked photo as a persisted-safe, downscaled data URL. */
export async function readImageFile(file: File, options: ReadImageOptions = {}): Promise<string> {
  const raw = await readFileAsDataUrl(file);
  return shrinkDataUrl(raw, options);
}

/** Rough size of a data URL payload in bytes (base64 → 3/4). */
export function dataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  if (comma < 0) return dataUrl.length;
  return Math.round(((dataUrl.length - comma - 1) * 3) / 4);
}
