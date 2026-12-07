export const MAX_STOREFRONT_MEDIA_BYTES = 200 * 1024;

export interface CompressedImageResult {
  file: File;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
}

function loadImageElement(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to decode selected image"));
    img.src = objectUrl;
  });
}

function renderCanvasBlob(
  img: HTMLImageElement,
  width: number,
  height: number,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function replaceExtension(name: string, ext: string): string {
  const clean = name.replace(/\.[^/.]+$/, "");
  return `${clean || "media"}.${ext}`;
}

/**
 * Compresses any browser-readable image strictly under `maxBytes` (default 200 KB)
 * using progressive quality & dimension scaling before upload.
 */
export async function compressImageUnderLimit(
  inputFile: File,
  options?: { maxBytes?: number; maxDimension?: number },
): Promise<CompressedImageResult> {
  const maxBytes = options?.maxBytes ?? MAX_STOREFRONT_MEDIA_BYTES;
  const maxInitialDim = options?.maxDimension ?? 1600;

  if (!inputFile.type.startsWith("image/")) {
    throw new Error("Please select a valid image file (JPG, PNG, WebP, AVIF)");
  }
  if (inputFile.size > 25 * 1024 * 1024) {
    throw new Error("Source image must be under 25 MB before compression");
  }

  const objectUrl = URL.createObjectURL(inputFile);
  try {
    const img = await loadImageElement(objectUrl);
    const naturalW = img.naturalWidth || img.width;
    const naturalH = img.naturalHeight || img.height;
    if (!naturalW || !naturalH) {
      throw new Error("Selected image has invalid dimensions");
    }

    const baseScale = Math.min(1, maxInitialDim / Math.max(naturalW, naturalH));
    const width0 = Math.round(naturalW * baseScale);
    const height0 = Math.round(naturalH * baseScale);

    // If source is already WebP/JPEG within size and dimension budget, return as-is.
    if (
      inputFile.size <= maxBytes &&
      (inputFile.type === "image/webp" || inputFile.type === "image/jpeg") &&
      baseScale === 1
    ) {
      return {
        file: inputFile,
        originalSize: inputFile.size,
        compressedSize: inputFile.size,
        width: naturalW,
        height: naturalH,
      };
    }

    const candidateMimeTypes = ["image/webp", "image/jpeg"];
    const dimensionScales = [1, 0.85, 0.72, 0.6, 0.48, 0.36];
    const qualitySteps = [0.88, 0.8, 0.72, 0.64, 0.56, 0.48, 0.4];

    for (const mimeType of candidateMimeTypes) {
      const ext = mimeType === "image/webp" ? "webp" : "jpg";
      for (const dimScale of dimensionScales) {
        const w = Math.max(320, Math.round(width0 * dimScale));
        const h = Math.max(200, Math.round(height0 * dimScale));

        for (const q of qualitySteps) {
          const blob = await renderCanvasBlob(img, w, h, mimeType, q);
          if (!blob || blob.type !== mimeType) continue;
          if (blob.size <= maxBytes) {
            const outFile = new File([blob], replaceExtension(inputFile.name, ext), {
              type: mimeType,
              lastModified: Date.now(),
            });
            return {
              file: outFile,
              originalSize: inputFile.size,
              compressedSize: outFile.size,
              width: w,
              height: h,
            };
          }
        }
      }
    }

    throw new Error(
      `Image could not be compressed below ${Math.round(maxBytes / 1024)} KB. Please try a simpler crop or lower-detail asset.`,
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
