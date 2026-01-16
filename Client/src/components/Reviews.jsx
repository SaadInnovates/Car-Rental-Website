import React, { useState } from "react";
import axios from "axios";
import "../styles/Reviews.css";

const Reviews = ({ carId }) => {
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);

  const submit = async () => {
    if (!comment.trim()) return alert("Please write a review");

    await axios.post("/api/reviews", {
      car_id: carId,
      rating,
      comment,
    });

    setComment("");
    setRating(5);
  };

  return (
    <div className="review-box">
      <h4>Leave a review</h4>

      {/* ⭐ Rating selector */}
      <select
        value={rating}
        onChange={(e) => setRating(Number(e.target.value))}
      >
        {[5, 4, 3, 2, 1].map((r) => (
          <option key={r} value={r}>
            {r} ★
          </option>
        ))}
      </select>

      <textarea
        placeholder="Share your experience"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
      />

      <button onClick={submit}>Submit Review</button>
    </div>
  );
};

export default Reviews;
