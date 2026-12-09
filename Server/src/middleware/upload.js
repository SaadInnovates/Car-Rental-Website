import multer from "multer";
import { fileTypeFromBuffer } from "file-type";
import { env } from "../config/env.js";
import { badRequest } from "../lib/errors.js";

const MAX_BYTES = env.UPLOAD_MAX_MB * 1024 * 1024;
const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/avif", "avif"],
]);

const multerSingle = (field) =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1, fields: 20 } }).single(field);

/**
 * Accepts one image in `field`, kept in memory (never written to a temp file; it is re-encoded
 * by lib/images.js before anything is stored).
 * The type is detected from the file's bytes, not its name or the browser's claim.
 * Sets req.image = { buffer, mime, ext }.
 */
export const imageUpload = (field) => tag(field, [
  (req, res, next) =>
    multerSingle(field)(req, res, (err) => {
      if (!err) return next();
      if (err.code === "LIMIT_FILE_SIZE") return next(badRequest(`Image must be ${env.UPLOAD_MAX_MB} MB or smaller`, "FILE_TOO_LARGE"));
      return next(badRequest(err.message, "UPLOAD_ERROR"));
    }),
  async (req, _res, next) => {
    if (!req.file) throw badRequest(`Attach an image in the "${field}" field`, "FILE_REQUIRED");
    const type = await fileTypeFromBuffer(req.file.buffer);
    if (!type || !ALLOWED.has(type.mime)) throw badRequest("Only JPEG, PNG, WebP or AVIF images are allowed", "UNSUPPORTED_FILE_TYPE");
    req.image = { buffer: req.file.buffer, mime: type.mime, ext: ALLOWED.get(type.mime) };
    next();
  },
]);

// Lets the OpenAPI generator document the multipart body.
function tag(field, handlers) {
  handlers.forEach((h) => (h.uploadField = field));
  return handlers;
}
