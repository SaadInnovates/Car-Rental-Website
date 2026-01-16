import express from "express";
import {
  getProfile,
  updateProfile,
  deleteProfile,
  getUserBookings,
  upload,
  becomeHost,
  checkHostStatus,
} from "../controllers/userController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";
const router = express.Router();

router.get("/profile", authenticateToken, getProfile);
router.put(
  "/profile",
  authenticateToken,
  upload.single("profile_image"),
  updateProfile
);
router.delete("/profile", authenticateToken, deleteProfile);
router.get("/bookings", authenticateToken, getUserBookings);

router.post("/become-host", authenticateToken, becomeHost);

router.get("/host-status", authenticateToken, checkHostStatus);

export default router;
