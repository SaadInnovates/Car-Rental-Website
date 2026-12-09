import { z } from "zod";
import { idParam, trimmed } from "../../middleware/validate.js";
import { paginationQuery } from "../../lib/pagination.js";

export const ticketStatus = z.enum(["open", "in_progress", "closed"]);

export const supportSchemas = {
  create: { body: z.object({ subject: trimmed(3, 200), message: trimmed(10, 5000) }) },
  byId: { params: z.object({ id: idParam }) },
  reply: { params: z.object({ id: idParam }), body: z.object({ message: trimmed(1, 5000) }) },
  adminList: { query: z.object({ ...paginationQuery, status: ticketStatus.optional() }) },
};
