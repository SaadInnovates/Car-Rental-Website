import { z } from "zod";
import { idParam } from "../../middleware/validate.js";
import { paginationQuery } from "../../lib/pagination.js";

const rating = z.coerce.number().int().min(1, "Rating must be 1–5").max(5, "Rating must be 1–5");
const comment = z.string().trim().max(2000).nullish();

export const reviewsSchemas = {
  listForCar: { params: z.object({ id: idParam }), query: z.object(paginationQuery) },
  create: { params: z.object({ id: idParam }), body: z.object({ rating, comment }) },
  update: {
    params: z.object({ id: idParam }),
    body: z
      .object({ rating: rating.optional(), comment })
      .refine((b) => b.rating !== undefined || b.comment !== undefined, { message: "Nothing to update" }),
  },
  byId: { params: z.object({ id: idParam }) },
};
