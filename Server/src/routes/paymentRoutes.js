import express from "express";
import {
  makePayment,
  downloadInvoice,
} from "../controllers/paymentController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Make a payment
router.post("/", authenticateToken, makePayment);

// Download invoice PDF
router.get("/invoice/:booking_id", authenticateToken, downloadInvoice);

export default router;
