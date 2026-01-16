import express from "express";
import { authenticateToken } from "../middleware/authMiddleware.js";
import {
  hostDashboard,
  addCar,
  editCar,
  removeCar,
  pauseCar,
  approveBooking,
  rejectBooking,
  completeBooking,
  getSingleCar,
  getBookingRequests,
  getEarningsOverview,
  addCarImage,
  deleteCarImage,
  blockDates,
  getBlockedDates,
  unblockDate,
} from "../controllers/hostController.js";

import { uploadCarImage } from "../controllers/hostController.js";

const router = express.Router();

/* ================= DASHBOARD ================= */
router.get("/dashboard", authenticateToken, hostDashboard);

/* ================= CAR CRUD ================= */
router.post("/cars", authenticateToken, addCar);
router.get("/cars/:id", authenticateToken, getSingleCar);
router.put("/cars/:id", authenticateToken, editCar);
router.delete("/cars/:id", authenticateToken, removeCar);
router.patch("/cars/:id/availability", authenticateToken, pauseCar);

// Car images
router.post(
  "/cars/:id/image",
  authenticateToken,
  uploadCarImage.single("image"),
  addCarImage
);
router.delete("/cars/:carId/image/:imageId", authenticateToken, deleteCarImage);

/* ================= BLOCKED DATES ================= */
router.get("/cars/:id/blocked-dates", authenticateToken, getBlockedDates);
router.post("/cars/:id/block-dates", authenticateToken, blockDates);
router.patch("/cars/:id/unblock-date", authenticateToken, unblockDate);

/* ================= BOOKINGS ================= */
router.patch("/bookings/:id/approve", authenticateToken, approveBooking);
router.patch("/bookings/:id/reject", authenticateToken, rejectBooking);
router.patch("/bookings/:id/complete", authenticateToken, completeBooking);
router.get("/bookings", authenticateToken, getBookingRequests);

/* ================= EARNINGS ================= */
router.get("/earnings", authenticateToken, getEarningsOverview);

export default router;
