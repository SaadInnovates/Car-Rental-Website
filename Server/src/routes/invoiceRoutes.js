import express from "express";
import { getBookingInvoice } from "../controllers/invoiceController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get invoice by booking ID (only for logged-in user)
router.get("/:id", authenticateToken, getBookingInvoice);

export default router;
