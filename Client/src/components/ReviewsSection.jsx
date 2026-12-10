import { useContext, useState } from "react";
import { FaStar } from "react-icons/fa";
import { AuthContext } from "../context/AuthContext";
import { carsApi, reviewsApi } from "../api";
import { DEFAULT_AVATAR, fallbackImage, imageOr } from "../config";
import Button from "./ui/Button";

const VISIBLE = 6;

function Stars({ value, className = "tw:size-3" }) {
  return (
    <span className="tw:inline-flex tw:gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <FaStar key={s} className={`${className} ${s <= value ? "tw:text-primary" : "tw:text-border-strong"}`} aria-hidden="true" />
      ))}
    </span>
  );
}

/** Reviews. The parent owns the list and reloads it via onChanged after any change. */
const ReviewsSection = ({ carId, hostId, reviews, rating: carRating, reviewCount, onChanged }) => {
  const { user } = useContext(AuthContext);
  const [showForm, setShowForm] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // The car's own figures (all reviews), not just the page of reviews loaded here.
  const total = reviewCount ?? reviews.length;
  const average = carRating ?? (reviews.length ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0);
  const alreadyReviewed = user && reviews.some((r) => r.user_id === user.id);
  const canWrite = user && user.id !== hostId && !alreadyReviewed;
  const shown = showAll ? reviews : reviews.slice(0, VISIBLE);

  const resetForm = () => {
    setComment("");
    setRating(5);
    setEditing(null);
    setShowForm(false);
    setError("");
  };

  const submit = async (e) => {
    e.preventDefault();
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

  const errorBox = error && (
    <p role="alert" className="tw:mb-4 tw:rounded-md tw:bg-danger-soft tw:px-3.5 tw:py-2.5 tw:text-sm tw:text-danger">
      {error}
    </p>
  );

  return (
    <div>
      <div className="tw:mb-6 tw:flex tw:flex-wrap tw:items-center tw:justify-between tw:gap-4">
        <h2 className="tw:m-0 tw:flex tw:items-center tw:gap-2 tw:text-xl tw:font-bold">
          {total > 0 ? (
            <>
              <FaStar className="tw:size-4 tw:text-primary" aria-hidden="true" />
              {Number(average).toFixed(1)} · {total} review{total === 1 ? "" : "s"}
            </>
          ) : (
            "Reviews"
          )}
        </h2>
        {canWrite && !showForm && (
          <Button variant="secondary" size="sm" onClick={() => setShowForm(true)}>
            Write a review
          </Button>
        )}
      </div>

      {!showForm && errorBox}

      {showForm && (
        <form onSubmit={submit} className="tw:mb-8 tw:rounded-md tw:bg-surface-alt tw:p-5">
          <h3 className="tw:mb-1 tw:text-base tw:font-semibold">{editing ? "Edit your review" : "How was your trip?"}</h3>
          {!editing && (
            <p className="tw:mb-4 tw:text-sm tw:text-text-muted">You can review a car after completing a trip with it.</p>
          )}
          <fieldset className="tw:mb-4 tw:flex tw:items-center tw:gap-1">
            <legend className="tw:sr-only">Rating</legend>
            {[1, 2, 3, 4, 5].map((s) => (
              <button
                key={s}
                type="button"
                aria-label={`${s} star${s === 1 ? "" : "s"}`}
                aria-pressed={s === rating}
                onClick={() => setRating(s)}
                className="tw:flex tw:size-9 tw:items-center tw:justify-center tw:rounded-pill tw:border-0 tw:bg-transparent tw:p-0 tw:transition-colors tw:hover:bg-surface"
              >
                <FaStar className={`tw:size-5 ${s <= rating ? "tw:text-primary" : "tw:text-border-strong"}`} aria-hidden="true" />
              </button>
            ))}
            <span className="tw:ml-2 tw:text-sm tw:text-text-muted">{rating} of 5</span>
          </fieldset>
          <label htmlFor="review-comment" className="tw:sr-only">
            Your review
          </label>
          <textarea
            id="review-comment"
            placeholder="What was the car like? How was the handover?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={2000}
            rows={4}
            className="tw:block tw:w-full tw:resize-y tw:rounded-md tw:border tw:border-border-strong tw:bg-surface tw:px-3.5 tw:py-3 tw:text-[0.9375rem] tw:text-text tw:outline-none tw:transition-colors tw:focus:border-text"
          />
          <div className="tw:mt-4">{errorBox}</div>
          <div className="tw:flex tw:justify-end tw:gap-2">
            <Button variant="ghost" onClick={resetForm}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save changes" : "Post review"}
            </Button>
          </div>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="tw:m-0 tw:text-text-muted">No reviews yet. Renters can review the car after their trip.</p>
      ) : (
        <ul className="tw:m-0 tw:grid tw:list-none tw:gap-x-12 tw:gap-y-8 tw:p-0 tw:md:grid-cols-2">
          {shown.map((review) => (
            <li key={review.id}>
              <div className="tw:flex tw:items-center tw:gap-3">
                <img
                  src={imageOr(review.user_profile_image, DEFAULT_AVATAR)}
                  onError={fallbackImage(DEFAULT_AVATAR)}
                  alt=""
                  className="tw:size-10 tw:shrink-0 tw:rounded-full tw:bg-surface-alt tw:object-cover"
                />
                <div className="tw:min-w-0">
                  <p className="tw:m-0 tw:truncate tw:font-semibold">{review.user_name}</p>
                  <p className="tw:m-0 tw:text-sm tw:text-text-muted">
                    {new Date(review.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
                  </p>
                </div>
              </div>
              <div className="tw:mt-2.5">
                <Stars value={review.rating} />
              </div>
              {review.comment && <p className="tw:mt-1.5 tw:mb-0 tw:leading-relaxed">{review.comment}</p>}

              {(user?.id === review.user_id || user?.role === "admin") && (
                <div className="tw:mt-2 tw:flex tw:gap-4 tw:text-sm">
                  {user?.id === review.user_id && (
                    <button
                      type="button"
                      className="tw:border-0 tw:bg-transparent tw:p-0 tw:font-semibold tw:text-text tw:underline tw:underline-offset-4"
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
                  <button
                    type="button"
                    onClick={() => remove(review.id)}
                    className="tw:border-0 tw:bg-transparent tw:p-0 tw:font-semibold tw:text-danger tw:underline tw:underline-offset-4"
                  >
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {reviews.length > VISIBLE && (
        <Button variant="secondary" className="tw:mt-8" onClick={() => setShowAll((v) => !v)}>
          {showAll ? "Show fewer reviews" : `Show all ${reviews.length} reviews`}
        </Button>
      )}
    </div>
  );
};

export default ReviewsSection;
