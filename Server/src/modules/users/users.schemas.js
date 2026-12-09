import { z } from "zod";
import { idParam, trimmed } from "../../middleware/validate.js";
import { paginationQuery } from "../../lib/pagination.js";

const phone = z
  .string()
  .trim()
  .regex(/^\+?[0-9 ()-]{7,20}$/, "Enter a valid phone number")
  .nullish()
  .or(z.literal("").transform(() => null));

export const usersSchemas = {
  updateMe: {
    body: z
      .object({ name: trimmed(2, 100).optional(), phone })
      .refine((b) => b.name !== undefined || b.phone !== undefined, { message: "Nothing to update" }),
  },
  deleteMe: { body: z.object({ password: z.string().min(1, "Enter your password").max(128) }) },
  myList: { query: z.object(paginationQuery) },

  adminList: {
    query: z.object({
      ...paginationQuery,
      search: z.string().trim().max(100).optional(),
      role: z.enum(["user", "host", "admin"]).optional(),
    }),
  },
  adminUpdate: { params: z.object({ id: idParam }), body: z.object({ role: z.enum(["user", "host", "admin"]) }) },
  byId: { params: z.object({ id: idParam }) },
};
