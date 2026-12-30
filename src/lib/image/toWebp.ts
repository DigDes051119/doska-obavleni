/**
 * Converts any browser-readable image File to a resized, compressed WebP File
 * (with automatic resized JPEG fallback for older iOS/Safari browsers where
 * canvas WebP encoding is unsupported or silently returns PNG).
 * Runs client-side via Canvas so it works seamlessly with Cloudflare Workers.
 */

interface DecodedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement below
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Failed to decode image"));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

function encodeCanvas(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob(resolve, mimeType, quality);
    } catch {
      resolve(null);
    }
  });
}

export async function convertToWebp(
  file: File,
  maxDimension = 1280,
  quality = 0.8
): Promise<File> {
  const decoded = await decodeImage(file);
  try {
    const srcW = Math.max(1, decoded.width);
    const srcH = Math.max(1, decoded.height);
    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    ctx.drawImage(decoded.source, 0, 0, width, height);

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";

    // Strictly verify MIME type: older Safari returns image/png instead of image/webp
    const webpBlob = await encodeCanvas(canvas, "image/webp", quality);
    if (webpBlob && webpBlob.type === "image/webp" && webpBlob.size > 0) {
      return new File([webpBlob], `${baseName}.webp`, { type: "image/webp" });
    }

    // Fallback: re-draw on white background and compress to resized JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(decoded.source, 0, 0, width, height);

    const jpegBlob = await encodeCanvas(canvas, "image/jpeg", quality);
    if (jpegBlob && jpegBlob.type === "image/jpeg" && jpegBlob.size > 0) {
      return new File([jpegBlob], `${baseName}.jpg`, { type: "image/jpeg" });
    }

    return file;
  } finally {
    decoded.cleanup();
  }
}
