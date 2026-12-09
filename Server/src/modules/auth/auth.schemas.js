import { z } from "zod";
import { trimmed } from "../../middleware/validate.js";

export const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address")).pipe(z.string().max(255));
export const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");
const token = z.string().min(20).max(200);

export const authSchemas = {
  register: { body: z.object({ name: trimmed(2, 100), email, password }) },
  login: { body: z.object({ email, password: z.string().min(1).max(128) }) },
  verifyEmail: { body: z.object({ token }) },
  email: { body: z.object({ email }) },
  resetPassword: { body: z.object({ token, password }) },
};
