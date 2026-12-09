// Downscales a photo in the browser before upload: a 12 MP phone picture (5–10 MB) becomes a few
// hundred KB, so uploads are fast on mobile data and stay far below any proxy's body limit. The
// server still validates and re-encodes whatever arrives; this is only about transfer size.
const QUALITY = 0.88;

export async function shrinkImage(file, maxSide = 2400) {
  if (!(file instanceof Blob) || !/^image\/(jpeg|png|webp|avif)$/.test(file.type)) return file;
  try {
    // "from-image" applies the EXIF rotation, so portrait photos stay upright.
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1.5 * 1024 * 1024) {
      bitmap.close();
      return file; // already small enough
    }
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", QUALITY));
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return file; // e.g. no WebP encoder
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch {
    return file; // unsupported browser or undecodable file: let the server decide
  }
}
