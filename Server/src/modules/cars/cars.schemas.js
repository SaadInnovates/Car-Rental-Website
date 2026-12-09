import { z } from "zod";
import { idParam, isoDate, trimmed } from "../../middleware/validate.js";
import { paginationQuery } from "../../lib/pagination.js";

const price = z.coerce.number().positive().max(99_999_999).multipleOf(0.01);

const carFields = {
  brand: trimmed(1, 60),
  model: trimmed(1, 60),
  year: z.coerce.number().int().min(1950).max(new Date().getFullYear() + 1),
  car_type: trimmed(1, 40),
  city: trimmed(1, 80),
  price_per_day: price.transform(String),
  description: z.string().trim().max(5000).nullish(),
  seats: z.coerce.number().int().min(1).max(60).nullish(),
  transmission: trimmed(1, 20).nullish(),
  fuel_type: trimmed(1, 20).nullish(),
  // { Safety: { abs: true, airbags: true }, Comfort: { ac: true }, ... }
  features_json: z.record(z.string().max(40), z.record(z.string().max(60), z.boolean())).optional(),
  is_available: z.boolean().optional(),
};

export const carIdParams = z.object({ id: idParam });

export const carsSchemas = {
  search: {
    query: z
      .object({
        ...paginationQuery,
        city: z.string().trim().max(80).optional(),
        brand: z.string().trim().max(300).optional(), // comma-separated
        type: z.string().trim().max(40).optional(),
        search: z.string().trim().max(80).optional(),
        minPrice: z.coerce.number().min(0).optional(),
        maxPrice: z.coerce.number().min(0).optional(),
        startDate: isoDate.optional(),
        endDate: isoDate.optional(),
        sort: z.enum(["newest", "price_asc", "price_desc", "rating"]).default("newest"),
      })
      .refine((q) => !q.startDate === !q.endDate, { message: "Give both startDate and endDate", path: ["endDate"] })
      .refine((q) => !q.startDate || q.endDate >= q.startDate, { message: "endDate must be on or after startDate", path: ["endDate"] }),
  },
  byId: { params: carIdParams },
  manageList: { query: z.object({ ...paginationQuery, search: z.string().trim().max(80).optional() }) },
  create: { body: z.object(carFields) },
  update: {
    params: carIdParams,
    body: z
      .object(carFields)
      .partial()
      .refine((b) => Object.keys(b).length > 0, { message: "Nothing to update" }),
  },
  image: { params: z.object({ id: idParam, imageId: idParam }) },
  blockDates: {
    params: carIdParams,
    body: z.object({ start_date: isoDate, end_date: isoDate }),
  },
  unblockDate: { params: z.object({ id: idParam, date: isoDate }) },
};
