import {
  createTicket,
  getTicketsByUserId,
  addTicketReply,
  getTicketById,
  getUserById,
  closeTicket,
} from "../models/supportModel.js";
import nodemailer from "nodemailer";

// Setup nodemailer transporter
const transporter = nodemailer.createTransport({
  service: "gmail", // or your provider
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Submit a new ticket
const submitTicket = async (req, res) => {
  try {
    const { subject, message } = req.body;

    const ticket = await createTicket(req.user.id, subject, message);

    // Send email to admin
    await transporter.sendMail({
      from: `"AUTOINNOVATES Support" <${process.env.EMAIL_USER}>`,
      to: process.env.ADMIN_EMAIL,
      subject: `New Support Ticket: ${subject}`,
      html: `
    <h2>New Support Ticket Submitted</h2>
    <p><strong>User ID:</strong> ${req.user.id}</p>
    <p><strong>Subject:</strong> ${subject}</p>
    <p><strong>Message:</strong><br/>${message}</p>
    <p>
      <a href="${process.env.ADMIN_PORTAL_URL}/admin/reply/${ticket.id}">
        Click here to view and respond
      </a>
    </p>
    <hr />
    <p>© AUTOINNOVATES</p>
  `,
    });

    res.status(201).json(ticket);
  } catch (err) {
    console.error("Failed to submit ticket:", err);
    res.status(500).json({ message: err.message });
  }
};

// Admin replies to ticket
const submitReply = async (req, res) => {
  try {
    const { reply } = req.body;
    const { ticketId } = req.params;
    const adminId = req.user.id;

    // Save the admin reply
    const newReply = await addTicketReply(ticketId, adminId, reply);

    // Close the ticket
    const updatedTicket = await closeTicket(ticketId);

    // Get user info
    const user = await getUserById(updatedTicket.user_id);

    if (user?.email) {
      await transporter.sendMail({
        from: `"AUTOINNOVATES Support" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `Reply to Your Support Ticket: ${updatedTicket.subject}`,
        html: `
          <h2>Reply from AUTOINNOVATES Support</h2>
          <p><strong>Ticket:</strong> ${updatedTicket.subject}</p>
          <p><strong>Reply:</strong><br>${reply}</p>
          <p>This ticket is now closed. You can view it <a href="${process.env.USER_PORTAL_URL}/support">here</a>.</p>
          <hr>
          <p>© AUTOINNOVATES</p>
        `,
      });
    }

    res
      .status(201)
      .json({ reply: newReply, ticket: updatedTicket, status: "closed" });
  } catch (err) {
    console.error("Failed to submit reply:", err);
    res.status(500).json({ message: err.message });
  }
};

// View tickets for logged-in user
const viewTickets = async (req, res) => {
  try {
    const tickets = await getTicketsByUserId(req.user.id);
    res.json(tickets);
  } catch (err) {
    console.error("Failed to fetch tickets:", err);
    res.status(500).json({ message: err.message });
  }
};

// Publicly fetch a ticket by ID (used in the link sent to admin email)
const getTicketPublic = async (req, res) => {
  try {
    const { ticketId } = req.params;
    console.log("Fetching ticket ID:", ticketId); // Add this
    const ticket = await getTicketById(ticketId);
    console.log("Ticket found:", ticket); // Add this
    if (!ticket) return res.status(404).json({ message: "Ticket not found" });
    res.json(ticket);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};

// Admin reply via public link (no login needed)
// Admin reply via public link (no login needed)
const submitReplyPublic = async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { reply } = req.body;

    console.log("Public reply attempt for ticket:", ticketId);

    // Save reply in DB (adminId = 0 for public link)
    const newReply = await addTicketReply(ticketId, 0, reply);

    // Close the ticket after reply and get updated ticket
    const updatedTicket = await closeTicket(ticketId);

    // Get user info
    const user = await getUserById(updatedTicket.user_id);

    if (user?.email) {
      await transporter.sendMail({
        from: `"AUTOINNOVATES Support" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: `Reply to Your Support Ticket: ${updatedTicket.subject}`,
        html: `
          <h2>Reply from AUTOINNOVATES Support</h2>
          <p><strong>Ticket:</strong> ${updatedTicket.subject}</p>
          <p><strong>Reply:</strong><br>${reply}</p>
          <p>This ticket is now closed. You can view it <a href="${process.env.USER_PORTAL_URL}/support">here</a>.</p>
          <hr>
          <p>© AUTOINNOVATES</p>
        `,
      });
    }

    res
      .status(201)
      .json({ reply: newReply, ticket: updatedTicket, status: "closed" });
  } catch (err) {
    console.error("SubmitReplyPublic error:", err);
    res.status(500).json({ message: err.message });
  }
};

export {
  submitTicket,
  viewTickets,
  submitReply,
  getTicketPublic,
  submitReplyPublic,
};
