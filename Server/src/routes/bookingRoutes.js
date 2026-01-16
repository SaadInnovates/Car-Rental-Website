import express from "express";
import {
  bookCar,
  cancelBookingController,
  getUserBookings,
} from "../controllers/bookingController.js";

import { getUnavailableDatesController } from "../controllers/carController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Book a car
router.post("/", authenticateToken, bookCar);

// Cancel booking
router.put("/cancel/:id", authenticateToken, cancelBookingController);

// Get user's bookings
router.get("/mybookings", authenticateToken, getUserBookings);

router.get("/car/:id/unavailable-dates", getUnavailableDatesController);

export default router;
