const MAX_EDGE = 1600;
const QUALITY = 0.82;

/**
 * A copy of the photo whose long edge is at most 1600 px, as JPEG, so uploads stay small
 * (phone photos are often 5–10 MB). Returns the original file if the browser cannot decode it.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || typeof createImageBitmap !== "function") return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file;
  }
}

/** A safe file extension for storage paths: letters and digits only. */
export function extensionOf(file: File) {
  const match = /\.([a-z0-9]{1,5})$/i.exec(file.name);
  return match ? match[1].toLowerCase() : "jpg";
}
