import { z } from "zod";
import { idParam, isoDate } from "../../middleware/validate.js";
import { paginationQuery } from "../../lib/pagination.js";

const status = z.enum(["pending", "approved", "rejected", "cancelled", "completed"]);

export const bookingsSchemas = {
  create: { body: z.object({ car_id: idParam, start_date: isoDate, end_date: isoDate }) },
  byId: { params: z.object({ id: idParam }) },
  list: { query: z.object({ ...paginationQuery, status: status.optional() }) },
  pay: {
    params: z.object({ id: idParam }),
    body: z.object({ method: z.enum(["cash_on_pickup", "card"]) }),
  },
};
