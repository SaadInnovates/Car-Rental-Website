import React, { useState, useContext, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import axios from "axios";
import "../styles/ReviewsSection.css";

const API_BASE = "http://localhost:5000/api";

const ReviewsSection = ({ carId, onReviewAdded }) => {
  const { user: authUser } = useContext(AuthContext);
  const [reviews, setReviews] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fetch reviews from backend including user info
  const fetchReviews = async () => {
    try {
      const res = await axios.get(`${API_BASE}/reviews/car/${carId}`);
      // Ensure each review has user object
      const mapped = res.data.map((r) => ({
        ...r,
        user: {
          name: r.user_name || "Anonymous",
          avatar: r.profile_image
            ? `http://localhost:5000/${r.profile_image}` // prepend host
            : "http://localhost:5000/images/default-avator.png",
        },
      }));
      setReviews(mapped);
    } catch (err) {
      console.error("Failed to fetch reviews", err);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [carId]);

  const average =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : "0.0";

  const submitReview = async () => {
    if (!comment.trim()) return alert("Please write a review");

    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const endpoint = editing
        ? `${API_BASE}/reviews/${editing.id}`
        : `${API_BASE}/reviews`;

      await axios[editing ? "put" : "post"](
        endpoint,
        { car_id: carId, rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setComment("");
      setRating(5);
      setEditing(null);
      setShowForm(false);
      fetchReviews();
      onReviewAdded && onReviewAdded();
    } catch (err) {
      console.error("Review submission error:", err.response || err);
      alert(
        err.response?.data?.message ||
          "Failed to submit review. Check if you are the host."
      );
    } finally {
      setLoading(false);
    }
  };

  const deleteReview = async (reviewId) => {
    if (!window.confirm("Are you sure you want to delete this review?")) return;
    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${API_BASE}/reviews/${reviewId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchReviews();
      onReviewAdded && onReviewAdded();
    } catch (err) {
      console.error(err);
      alert("Failed to delete review");
    }
  };

  return (
    <div className="reviews-section">
      {/* Summary */}
      <div className="reviews-summary">
        <div className="rating-big">
          <span className="rating-value">{average}</span>
          <span className="rating-max">/5</span>
          <div className="stars">
            {"★".repeat(Math.round(average))}
            {"☆".repeat(5 - Math.round(average))}
          </div>
          <p>{reviews.length} reviews</p>
        </div>

        {authUser && (
          <button
            className="write-review-btn"
            onClick={() => setShowForm(!showForm)}
          >
            ✍️ Write a review
          </button>
        )}
      </div>

      {/* Review Form */}
      {showForm && (
        <div className="review-form">
          <h4>{editing ? "Edit review" : "Write a review"}</h4>
          <div className="star-input">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                className={`star-btn ${s <= rating ? "active" : ""}`}
                onClick={() => setRating(s)}
              >
                ★
              </button>
            ))}
            <span>{rating}/5</span>
          </div>

          <textarea
            placeholder="Share your experience..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
          />

          <div className="form-actions">
            <button
              onClick={() => setShowForm(false)}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={submitReview}
              disabled={loading}
              className="btn-primary"
            >
              {loading ? "Submitting..." : "Submit"}
            </button>
          </div>
        </div>
      )}

      {/* Reviews List */}
      <div className="reviews-list">
        {reviews.length === 0 ? (
          <div className="no-reviews">
            <h4>No reviews yet</h4>
            <p>Be the first to review this car.</p>
          </div>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="review-card">
              <div className="review-header">
                <div className="reviewer">
                  <img src={review.user.avatar} alt="avatar" />
                  <div>
                    <strong>{review.user.name}</strong>
                    <span className="review-date">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="review-stars">
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </div>
              </div>

              <p className="review-text">{review.comment}</p>

              {authUser?.id === review.user_id && (
                <div className="review-actions">
                  <button
                    onClick={() => {
                      setEditing(review);
                      setRating(review.rating);
                      setComment(review.comment);
                      setShowForm(true);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => deleteReview(review.id)}
                    className="btn-delete"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ReviewsSection;
