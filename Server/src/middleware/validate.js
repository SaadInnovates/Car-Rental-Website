import { z } from "zod";
import { badRequest } from "../lib/errors.js";

/**
 * validate({ params, query, body }) — each a zod object schema (or a plain shape).
 * Parsed, coerced values land on req.valid.{params,query,body}. Express 5's req.query is
 * read-only, so handlers must read from req.valid, never req.body/req.query directly.
 */
export const validate = (schemas) => {
  const compiled = Object.fromEntries(
    Object.entries(schemas).map(([part, s]) => [part, s instanceof z.ZodType ? s : z.object(s)])
  );

  const mw = (req, _res, next) => {
    req.valid = {};
    for (const [part, schema] of Object.entries(compiled)) {
      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        const details = result.error.issues.map((i) => ({
          field: [part, ...i.path].join("."),
          message: i.message,
        }));
        throw badRequest(details[0]?.message ?? "Invalid input", "VALIDATION_ERROR", details);
      }
      req.valid[part] = result.data;
    }
    next();
  };
  mw.schemas = compiled; // read by the OpenAPI generator
  return mw;
};

/* Reusable field schemas */
export const idParam = z.coerce.number().int().positive();
export const isoDate = z.iso.date(); // YYYY-MM-DD
export const trimmed = (min, max) => z.string().trim().min(min).max(max);
