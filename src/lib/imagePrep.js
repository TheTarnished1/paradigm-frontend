// Client-side notebook & whiteboard photo preparation.
// Downscales large phone camera photos (e.g. 6-12 MB) into crisp <=1600px JPEG (~180-350 KB)
// so OCR works fast on mobile data and stays well under the 4 MB upload limit.

const MAX_EDGE_PX = 1600;
const JPEG_QUALITY = 0.84;
const SMALL_PASS_THROUGH_BYTES = 360 * 1024;

export const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp)$/i;

export function isImageFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith("image/")) {
    return /^image\/(png|jpeg|jpg|webp)$/i.test(file.type);
  }
  return IMAGE_EXT_REGEX.test(file.name || "");
}

function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image file."));
    img.src = url;
  });
}

export async function prepareStudyPhoto(file) {
  if (!isImageFile(file)) {
    throw new Error("Supported photo formats: PNG, JPEG, or WebP.");
  }

  const originalKB = Math.max(1, Math.round(file.size / 1024));
  const previewUrl = URL.createObjectURL(file);

  try {
    const img = await loadHtmlImage(previewUrl);
    const srcW = img.naturalWidth || img.width || 0;
    const srcH = img.naturalHeight || img.height || 0;
    if (!srcW || !srcH) {
      throw new Error("Image dimensions could not be read.");
    }

    const longest = Math.max(srcW, srcH);
    const scale = longest > MAX_EDGE_PX ? MAX_EDGE_PX / longest : 1;
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    // If already compact and within dimensions, keep crisp original bytes
    if (scale === 1 && file.size <= SMALL_PASS_THROUGH_BYTES) {
      return {
        file,
        previewUrl,
        originalKB,
        compressedKB: originalKB,
        width: srcW,
        height: srcH,
      };
    }

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return {
        file,
        previewUrl,
        originalKB,
        compressedKB: originalKB,
        width: srcW,
        height: srcH,
      };
    }

    // White paper fill prevents transparent PNG backgrounds turning black in JPEG
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise((resolve) =>
      canvas.toBlob((b) => resolve(b), "image/jpeg", JPEG_QUALITY)
    );

    if (!blob || blob.size >= file.size) {
      return {
        file,
        previewUrl,
        originalKB,
        compressedKB: originalKB,
        width: srcW,
        height: srcH,
      };
    }

    const baseName = (file.name || "board-photo").replace(/\.[^.]+$/, "");
    const compressedFile = new File([blob], `${baseName}.jpg`, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      previewUrl,
      originalKB,
      compressedKB: Math.max(1, Math.round(compressedFile.size / 1024)),
      width: targetW,
      height: targetH,
    };
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    throw err;
  }
}
