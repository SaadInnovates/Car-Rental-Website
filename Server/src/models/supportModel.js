import pool from "../config/db.js";

// Create a ticket
const createTicket = async (userId, subject, message) => {
  const { rows } = await pool.query(
    `INSERT INTO support_tickets(user_id, subject, message) 
     VALUES($1,$2,$3) RETURNING *`,
    [userId, subject, message]
  );
  return rows[0];
};

// Get tickets + replies for user
const getTicketsByUserId = async (userId) => {
  const { rows } = await pool.query(
    `SELECT t.*, 
            COALESCE(json_agg(json_build_object(
                'reply', r.reply, 
                'admin_id', r.admin_id, 
                'created_at', r.created_at
            )) FILTER (WHERE r.id IS NOT NULL), '[]') AS replies
     FROM support_tickets t
     LEFT JOIN ticket_replies r ON t.id = r.ticket_id
     WHERE t.user_id = $1
     GROUP BY t.id
     ORDER BY t.created_at DESC`,
    [userId]
  );
  return rows;
};

// Get user by ID (for email)
const getUserById = async (userId) => {
  const { rows } = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [userId]
  );
  return rows[0];
};

const getTicketById = async (ticketId) => {
  const { rows } = await pool.query(
    `SELECT * FROM support_tickets WHERE id = $1`,
    [ticketId]
  );
  return rows[0];
};

// Submit a reply to a ticket (admin)
const addTicketReply = async (ticketId, adminId, reply) => {
  const { rows } = await pool.query(
    `INSERT INTO ticket_replies(ticket_id, admin_id, reply)
     VALUES($1,$2,$3) RETURNING *`,
    [ticketId, adminId, reply]
  );
  return rows[0];
};

const closeTicket = async (ticketId) => {
  try {
    const { rows } = await pool.query(
      `UPDATE support_tickets 
       SET status = 'closed' 
       WHERE id = $1
       RETURNING *`,
      [ticketId]
    );

    if (!rows[0]) {
      throw new Error("Ticket not found");
    }

    return rows[0]; // return updated ticket
  } catch (err) {
    console.error("Failed to close ticket:", err);
    throw err;
  }
};

export {
  createTicket,
  closeTicket,
  getTicketsByUserId,
  addTicketReply,
  getTicketById,
  getUserById,
};
