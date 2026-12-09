// Every uploaded image is re-encoded before it is stored: rotated upright, stripped of metadata
// (phone photos carry GPS coordinates), resized and converted to WebP. Re-encoding also means the
// bytes we serve were produced by us, never passed through from the uploader.
import sharp from "sharp";
import { badRequest } from "./errors.js";

sharp.cache(false); // no decoded-image cache: keeps memory flat on small instances

const MAX_INPUT_PIXELS = 50_000_000; // ~8K x 6K; refuses decompression bombs before decoding them
const WEBP = { quality: 80, effort: 4 };

const open = (buffer) => sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" }).rotate();

async function encode(buffer, resize) {
  try {
    return await open(buffer).resize(resize).webp(WEBP).toBuffer();
  } catch (err) {
    const tooBig = /pixel limit/i.test(err.message);
    throw badRequest(
      tooBig ? "That image is too large. Use one under 50 megapixels." : "That image couldn't be read. Try a JPEG or PNG.",
      tooBig ? "IMAGE_TOO_LARGE" : "INVALID_IMAGE"
    );
  }
}

const webp = (buffer) => ({ buffer, mime: "image/webp", ext: "webp" });

/** Car photo: full size (max 1600 px on the long side) + a 480×360 card thumbnail (cropped). */
export async function processCarImage(buffer) {
  const [full, thumb] = await Promise.all([
    encode(buffer, { width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }),
    encode(buffer, { width: 480, height: 360, fit: "cover", position: "attention" }),
  ]);
  return { full: webp(full), thumb: webp(thumb) };
}

/** Profile picture: a 256 px square. */
export async function processAvatar(buffer) {
  return webp(await encode(buffer, { width: 256, height: 256, fit: "cover", position: "attention" }));
}
