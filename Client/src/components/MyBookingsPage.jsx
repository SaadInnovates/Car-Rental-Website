import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { bookingsApi, meApi } from "../api";
import { fallbackImage, imageOr } from "../config";
import "../styles/MyBookingsPage.css";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Requested" },
  { key: "approved", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "rejected", label: "Declined" },
];

const today = () => new Date().toISOString().slice(0, 10);
const fmt = (d) => new Date(`${d}T00:00:00`).toLocaleDateString();

const MyBookingsPage = () => {
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(location.state?.flash ? { type: "success", text: location.state.flash } : null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await meApi.bookings({ page, limit: 12, ...(filter !== "all" && { status: filter }) });
      setBookings(res.data);
      setMeta(res.meta);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (id, fn, successText) => {
    setBusyId(id);
    setNotice(null);
    try {
      await fn();
      if (successText) setNotice({ type: "success", text: successText });
      await load();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setBusyId(null);
    }
  };

  const cancel = (b) => {
    if (!window.confirm(`Cancel your booking of the ${b.brand} ${b.model}?`)) return;
    run(b.id, () => bookingsApi.cancel(b.id), "Booking cancelled.");
  };

  return (
    <div className="my-bookings-page fade-in">
      <header className="page-header">
        <h1>Your trips</h1>
        <div className="filters">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`filter-pill ${filter === f.key ? "active" : ""}`}
              onClick={() => {
                setFilter(f.key);
                setPage(1);
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
      </header>

      {notice && (
        <div className={`alert ${notice.type === "error" ? "alert-danger" : "alert-success"}`} role="status">
          {notice.text}
        </div>
      )}

      {loading ? (
        <div className="loading-container">
          <div className="spinner" />
          <p>Loading your trips…</p>
        </div>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <h3>No trips here yet</h3>
          <Link to="/cars" className="primary-btn">
            Browse cars
          </Link>
        </div>
      ) : (
        <div className="bookings-grid">
          {bookings.map((b) => {
            const busy = busyId === b.id;
            const canCancel = ["pending", "approved"].includes(b.status) && b.start_date > today();
            const canPay = b.status === "approved" && !b.payment_status;
            const hasInvoice = ["approved", "completed"].includes(b.status);
            return (
              <div key={b.id} className="booking-card slide-up">
                <div className="image-wrapper">
                  <img
                    src={imageOr(b.image_url)}
                    onError={fallbackImage()}
                    alt={`${b.brand} ${b.model}`}
                    className="car-image"
                  />
                </div>

                <div className="card-body">
                  <span className={`status-pill ${b.status}`}>{b.status}</span>
                  <h3>
                    {b.brand} {b.model}
                  </h3>
                  <p className="host">
                    {b.city} · hosted by {b.host_name}
                  </p>
                  <div className="dates">
                    {fmt(b.start_date)} → {fmt(b.end_date)} ({b.days} day{b.days === 1 ? "" : "s"})
                  </div>
                  <div className="price">${Number(b.total_price).toFixed(2)}</div>
                  {b.payment_status && (
                    <small className="text-muted">
                      Payment: {b.payment_method?.replaceAll("_", " ")} · {b.payment_status}
                    </small>
                  )}

                  <div className="actions">
                    {canPay && (
                      <button
                        className="secondary-btn"
                        disabled={busy}
                        onClick={() =>
                          run(b.id, () => bookingsApi.pay(b.id, "cash_on_pickup"), "Noted: you'll pay in cash at pickup.")
                        }
                      >
                        Pay at pickup
                      </button>
                    )}
                    {hasInvoice && (
                      <button className="secondary-btn" disabled={busy} onClick={() => run(b.id, () => bookingsApi.downloadInvoice(b.id))}>
                        Invoice (PDF)
                      </button>
                    )}
                    {canCancel && (
                      <button className="secondary-btn" disabled={busy} onClick={() => cancel(b)}>
                        Cancel
                      </button>
                    )}
                    <Link to={`/cars/${b.car_id}`} className="link-btn">
                      View car
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {meta && meta.totalPages > 1 && (
        <nav className="d-flex justify-content-center gap-2 my-4" aria-label="Pages">
          <button className="filter-pill" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            ← Previous
          </button>
          <span className="align-self-center">
            Page {meta.page} of {meta.totalPages}
          </span>
          <button className="filter-pill" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next →
          </button>
        </nav>
      )}
    </div>
  );
};

export default MyBookingsPage;
