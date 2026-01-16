import express from "express";
import {
  submitTicket,
  viewTickets,
  submitReply,
  getTicketPublic,
  submitReplyPublic,
} from "../controllers/supportController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", authenticateToken, submitTicket);
router.get("/mytickets", authenticateToken, viewTickets);
router.post("/reply/:ticketId", authenticateToken, submitReply);
router.get("/public/:ticketId", getTicketPublic);
router.post("/public/:ticketId/reply", submitReplyPublic);

export default router;
