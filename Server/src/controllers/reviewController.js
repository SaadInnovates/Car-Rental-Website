import {
  addReview,
  editReview,
  deleteReview,
  getReviewsByCarId,
} from "../models/reviewModel.js";

import pool from "../config/db.js";

// Write review
const writeReview = async (req, res) => {
  try {
    const { car_id, rating, comment } = req.body;

    if (!car_id || !rating) {
      return res.status(400).json({ message: "Rating and car required" });
    }

    // 1-Fetch the car to check owner
    const { rows: carRows } = await pool.query(
      "SELECT host_id FROM cars WHERE id = $1",
      [car_id]
    );

    if (carRows.length === 0) {
      return res.status(404).json({ message: "Car not found" });
    }

    const car = carRows[0];

    // 2-Prevent host from reviewing their own car
    if (car.host_id === req.user.id) {
      return res
        .status(403)
        .json({ message: "Hosts cannot review their own cars" });
    }

    // 3-Check if user has a booking for this car
    const { rows: bookingRows } = await pool.query(
      `SELECT id FROM bookings 
       WHERE car_id = $1 
       AND user_id = $2
       AND status != 'rejected'`,
      [car_id, req.user.id]
    );

    if (bookingRows.length === 0) {
      return res
        .status(403)
        .json({ message: "You can only review cars you have booked" });
    }

    // Add review
    const review = await addReview(req.user.id, car_id, rating, comment);

    res.status(201).json(review);
  } catch (err) {
    console.error("Error in writeReview:", err);
    res.status(500).json({ message: err.message });
  }
};

// Edit review
const editUserReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;

    const review = await editReview(
      req.params.id,
      req.user.id,
      rating,
      comment
    );

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    res.json(review);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Delete review
const deleteUserReview = async (req, res) => {
  try {
    const review = await deleteReview(req.params.id, req.user.id);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    res.json({ message: "Review deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// ✅ Get reviews by car
const getCarReviews = async (req, res) => {
  try {
    const reviews = await getReviewsByCarId(req.params.id);
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export { writeReview, editUserReview, deleteUserReview, getCarReviews };
