/** 把图片压到适合存进 localStorage 的尺寸，避免贴纸一多就写不进去。 */
export async function shrinkImage(
  dataUrl: string,
  max = 900,
  type: "image/jpeg" | "image/webp" | "image/png" = "image/jpeg",
  quality = 0.82
): Promise<string> {
  if (!dataUrl.startsWith("data:image/") || dataUrl.startsWith("data:image/svg")) return dataUrl;
  const image = new Image();
  image.src = dataUrl;
  await image.decode().catch(() => undefined);
  if (!image.naturalWidth) return dataUrl;
  const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
  if (scale >= 1 && dataUrl.length < 240_000) return dataUrl;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const out = canvas.toDataURL(type, quality);
  // Some older browsers fall back to PNG for unknown types; keep it only if smaller.
  return out.length < dataUrl.length ? out : dataUrl;
}
