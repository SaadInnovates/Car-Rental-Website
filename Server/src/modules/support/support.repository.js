import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db/client.js";
import { qualified } from "../../lib/sql.js";
import { supportTickets, ticketReplies, users } from "../../db/schema.js";

const ticketColumns = {
  id: supportTickets.id,
  user_id: supportTickets.user_id,
  subject: supportTickets.subject,
  message: supportTickets.message,
  status: supportTickets.status,
  created_at: supportTickets.created_at,
  updated_at: supportTickets.updated_at,
  user_name: users.name,
  user_email: users.email,
  reply_count: sql`(select count(*) from ${ticketReplies} r where r.ticket_id = ${qualified(supportTickets.id)})`.mapWith(Number),
};

export const supportRepository = {
  async list({ userId, status }, { limit, offset }) {
    const where = and(userId ? eq(supportTickets.user_id, userId) : undefined, status ? eq(supportTickets.status, status) : undefined);
    const [rows, [{ total }]] = await Promise.all([
      db
        .select(ticketColumns)
        .from(supportTickets)
        .innerJoin(users, eq(users.id, supportTickets.user_id))
        .where(where)
        .orderBy(desc(supportTickets.updated_at), desc(supportTickets.id))
        .limit(limit)
        .offset(offset),
      db.select({ total: count() }).from(supportTickets).where(where),
    ]);
    return { rows, total };
  },

  async findById(id) {
    const [row] = await db
      .select(ticketColumns)
      .from(supportTickets)
      .innerJoin(users, eq(users.id, supportTickets.user_id))
      .where(eq(supportTickets.id, id));
    return row ?? null;
  },

  async replies(ticketId) {
    return db
      .select({
        id: ticketReplies.id,
        message: ticketReplies.message,
        is_staff: ticketReplies.is_staff,
        created_at: ticketReplies.created_at,
        author_id: ticketReplies.author_id,
        author_name: users.name,
      })
      .from(ticketReplies)
      .leftJoin(users, eq(users.id, ticketReplies.author_id))
      .where(eq(ticketReplies.ticket_id, ticketId))
      .orderBy(asc(ticketReplies.created_at), asc(ticketReplies.id));
  },

  async create(values) {
    const [row] = await db.insert(supportTickets).values(values).returning();
    return row;
  },

  async addReply(values, status) {
    return db.transaction(async (tx) => {
      const [reply] = await tx.insert(ticketReplies).values(values).returning();
      // Touch updated_at even if the status doesn't change, so the ticket sorts to the top.
      await tx.update(supportTickets).set({ status, updated_at: new Date() }).where(eq(supportTickets.id, values.ticket_id));
      return reply;
    });
  },

  async setStatus(id, status) {
    const [row] = await db.update(supportTickets).set({ status }).where(eq(supportTickets.id, id)).returning();
    return row;
  },

  async countByStatus() {
    const rows = await db.select({ status: supportTickets.status, n: count() }).from(supportTickets).groupBy(supportTickets.status);
    return Object.fromEntries(rows.map((r) => [r.status, r.n]));
  },
};
