import { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { carsApi, reviewsApi } from "../api";
import { DEFAULT_AVATAR, fallbackImage, imageOr } from "../config";
import "../styles/ReviewsSection.css";

/** Reviews tab. The parent owns the list and reloads it via onChanged after any change. */
const ReviewsSection = ({ carId, hostId, reviews, onChanged }) => {
  const { user } = useContext(AuthContext);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const average = reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;
  const alreadyReviewed = user && reviews.some((r) => r.user_id === user.id);
  const canWrite = user && user.id !== hostId && !alreadyReviewed;

  const resetForm = () => {
    setComment("");
    setRating(5);
    setEditing(null);
    setShowForm(false);
    setError("");
  };

  const submit = async () => {
    setSaving(true);
    setError("");
    try {
      const body = { rating, comment: comment.trim() || null };
      if (editing) await reviewsApi.update(editing.id, body);
      else await carsApi.addReview(carId, body);
      resetForm();
      onChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await reviewsApi.remove(id);
      onChanged?.();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="reviews-section">
      <div className="reviews-summary">
        <div className="rating-big">
          <span className="rating-value">{reviews.length ? average.toFixed(1) : "–"}</span>
          <span className="rating-max">/5</span>
          <div className="stars">
            {"★".repeat(Math.round(average))}
            {"☆".repeat(5 - Math.round(average))}
          </div>
          <p>
            {reviews.length} review{reviews.length === 1 ? "" : "s"}
          </p>
        </div>

        {canWrite && !showForm && (
          <button className="write-review-btn" onClick={() => setShowForm(true)}>
            ✍️ Write a review
          </button>
        )}
      </div>
      {canWrite && !showForm && <small className="text-muted">You can review a car after completing a trip with it.</small>}

      {error && !showForm && <div className="alert alert-danger mt-2">{error}</div>}

      {showForm && (
        <div className="review-form">
          <h4>{editing ? "Edit your review" : "Write a review"}</h4>
          <div className="star-input">
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`${s} star${s === 1 ? "" : "s"}`}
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
            maxLength={2000}
          />

          {error && <div className="alert alert-danger">{error}</div>}

          <div className="form-actions">
            <button onClick={resetForm} className="btn-secondary">
              Cancel
            </button>
            <button onClick={submit} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Submit"}
            </button>
          </div>
        </div>
      )}

      <div className="reviews-list">
        {reviews.length === 0 ? (
          <div className="no-reviews">
            <h4>No reviews yet</h4>
            <p>Reviews appear here after renters complete a trip.</p>
          </div>
        ) : (
          reviews.map((review) => (
            <div key={review.id} className="review-card">
              <div className="review-header">
                <div className="reviewer">
                  <img
                    src={imageOr(review.user_profile_image, DEFAULT_AVATAR)}
                    onError={fallbackImage(DEFAULT_AVATAR)}
                    alt=""
                  />
                  <div>
                    <strong>{review.user_name}</strong>
                    <span className="review-date">{new Date(review.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
                <div className="review-stars" aria-label={`${review.rating} out of 5`}>
                  {"★".repeat(review.rating)}
                  {"☆".repeat(5 - review.rating)}
                </div>
              </div>

              {review.comment && <p className="review-text">{review.comment}</p>}

              {(user?.id === review.user_id || user?.role === "admin") && (
                <div className="review-actions">
                  {user?.id === review.user_id && (
                    <button
                      onClick={() => {
                        setEditing(review);
                        setRating(review.rating);
                        setComment(review.comment ?? "");
                        setShowForm(true);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  <button onClick={() => remove(review.id)} className="btn-delete">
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
