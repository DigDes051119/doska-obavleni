"use client";

export async function prepareAiImageBase64(
  imageUrl: string,
  maxSide = 448,
  quality = 0.72
): Promise<string> {
  const src =
    imageUrl.startsWith("https://") &&
    !imageUrl.startsWith(window.location.origin)
      ? `/api/image-proxy?url=${encodeURIComponent(imageUrl)}`
      : imageUrl;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Не удалось прочитать изображение"));
    el.src = src;
  });

  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || maxSide) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || maxSide) * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Не удалось подготовить изображение");
  }

  // White background in case of transparent PNG/WebP
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  const commaIdx = dataUrl.indexOf(",");
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}
