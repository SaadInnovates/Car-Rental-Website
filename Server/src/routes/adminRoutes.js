import express from "express";
import AdminController from "../controllers/adminController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

/* Dashboard */
router.get("/dashboard", authenticateToken, AdminController.dashboardStats);

/* Users */
router.get("/users", authenticateToken, AdminController.getUsers);
router.put(
  "/users/:userId/role",
  authenticateToken,
  AdminController.changeUserRole
);

router.get("/tickets/filter", authenticateToken, AdminController.filterTickets);

/* Cars */
router.get("/cars", authenticateToken, AdminController.getCars);
router.delete("/cars/:carId", authenticateToken, AdminController.deleteCar);

/* Bookings */
router.get("/bookings", authenticateToken, AdminController.getBookings);
router.put(
  "/bookings/:bookingId/cancel",
  authenticateToken,
  AdminController.cancelBooking
);

/* Support Tickets */
router.get("/tickets", authenticateToken, AdminController.getTickets);
router.post(
  "/tickets/:ticketId/reply",
  authenticateToken,
  AdminController.replyTicket
);

// Users
router.delete("/users/:userId", authenticateToken, AdminController.deleteUser);

// Bookings
router.delete(
  "/bookings/:bookingId",
  authenticateToken,
  AdminController.deleteBooking
);

export default router;
