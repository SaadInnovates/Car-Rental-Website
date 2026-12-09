import fs from "node:fs/promises";
import { afterAll, beforeEach } from "vitest";
import { pool } from "../src/db/client.js";
import { sentMail } from "../src/lib/mailer.js";

beforeEach(async () => {
  await pool.query(`truncate users, auth_tokens, cars, car_images, car_blocked_dates, bookings, payments,
                    reviews, support_tickets, ticket_replies restart identity cascade`);
  sentMail.length = 0;
});

afterAll(async () => {
  await fs.rm(".test-uploads", { recursive: true, force: true });
});
