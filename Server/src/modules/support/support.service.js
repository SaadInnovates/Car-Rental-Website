import { env } from "../../config/env.js";
import { notFound } from "../../lib/errors.js";
import { pageMeta, toOffset } from "../../lib/pagination.js";
import { sendMailInBackground, templates } from "../../lib/mailer.js";
import { supportRepository as repo } from "./support.repository.js";

async function visibleTicket(id, actor) {
  const ticket = await repo.findById(id);
  // Same 404 for "doesn't exist" and "not yours": ticket ids are guessable.
  if (!ticket || (actor.role !== "admin" && ticket.user_id !== actor.id)) throw notFound("Ticket");
  return ticket;
}

const page = async (filter, { page, limit }) => {
  const { rows, total } = await repo.list(filter, { limit, offset: toOffset({ page, limit }) });
  return { data: rows, meta: pageMeta({ page, limit }, total) };
};

export const supportService = {
  async create(actor, { subject, message }) {
    const ticket = await repo.create({ user_id: actor.id, subject, message });
    if (env.SUPPORT_INBOX) {
      const link = `${env.CLIENT_URL}/admin/tickets/${ticket.id}`;
      sendMailInBackground({ to: env.SUPPORT_INBOX, ...templates.ticketCreated({ ticket, user: actor, link }) });
    }
    return ticket;
  },

  listMine: (userId, query) => page({ userId }, query),
  listAll: (query) => page({ status: query.status }, query),

  async get(id, actor) {
    const ticket = await visibleTicket(id, actor);
    return { ...ticket, replies: await repo.replies(id) };
  },

  /**
   * Staff replies move the ticket to in_progress and email the user.
   * A user reply (re)opens it so it shows up for staff again.
   */
  async reply(id, actor, { message }) {
    const ticket = await visibleTicket(id, actor);
    const isStaff = actor.role === "admin";
    const reply = await repo.addReply(
      { ticket_id: id, author_id: actor.id, is_staff: isStaff, message },
      isStaff ? "in_progress" : "open"
    );
    if (isStaff && ticket.user_id !== actor.id) {
      const link = `${env.CLIENT_URL}/support/${ticket.id}`;
      sendMailInBackground({ to: ticket.user_email, ...templates.ticketReply({ ticket, message, link }) });
    }
    return reply;
  },

  async close(id, actor) {
    await visibleTicket(id, actor);
    return repo.setStatus(id, "closed");
  },

  countByStatus: () => repo.countByStatus(),
};
