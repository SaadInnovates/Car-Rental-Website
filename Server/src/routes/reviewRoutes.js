import express from "express";
import {
  writeReview,
  editUserReview,
  deleteUserReview,
  getCarReviews,
} from "../controllers/reviewController.js";
import { authenticateToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// Add review
router.post("/", authenticateToken, writeReview);

// Edit review
router.put("/:id", authenticateToken, editUserReview);

// Delete review
router.delete("/:id", authenticateToken, deleteUserReview);

// Get reviews for a car
router.get("/car/:id", getCarReviews);

export default router;
