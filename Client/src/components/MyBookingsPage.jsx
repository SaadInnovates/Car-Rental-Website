import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { bookingsApi, configApi, meApi } from "../api";
import { fallbackImage, imageOr } from "../config";
import "../styles/MyBookingsPage.css";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Requested" },
  { key: "approved", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "rejected", label: "Declined" },
  { key: "expired", label: "Expired" },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  const [cardPayments, setCardPayments] = useState(false);
  const [params, setParams] = useSearchParams();

  useEffect(() => {
    configApi
      .get()
      .then((c) => setCardPayments(c.card_payments))
      .catch(() => {});
  }, []);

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

  // Back from Stripe Checkout. The payment is confirmed by Stripe's webhook to our server, which
  // can land a moment after the redirect, so check the booking a few times before giving up.
  useEffect(() => {
    const result = params.get("payment");
    const bookingId = Number(params.get("booking"));
    if (!result) return;
    setParams({}, { replace: true });
    if (result === "cancelled") {
      setNotice({ type: "error", text: "Payment cancelled. You haven't been charged; you can try again any time." });
      return;
    }
    (async () => {
      setNotice({ type: "success", text: "Confirming your payment…" });
      for (let i = 0; i < 5; i++) {
        const b = await bookingsApi.get(bookingId).catch(() => null);
        if (b?.payment_status === "paid") {
          setNotice({ type: "success", text: "Payment received. You're all set for your trip." });
          await load();
          return;
        }
        await sleep(2000);
      }
      setNotice({ type: "success", text: "Payment submitted. It can take a minute to show as paid here." });
      await load();
    })();
  }, [params, setParams, load]);

  const payByCard = async (b) => {
    setBusyId(b.id);
    setNotice(null);
    try {
      const { checkout_url } = await bookingsApi.pay(b.id, "card");
      window.location.assign(checkout_url); // Stripe's hosted page; card details never touch our site
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      setBusyId(null);
    }
  };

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
            const unpaid = b.status === "approved" && b.payment_status !== "paid";
            const cashChosen = b.payment_method === "cash_on_pickup" && b.payment_status === "pending";
            const canPayCard = unpaid && cardPayments;
            const canPayCash = unpaid && !cashChosen;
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
                      Payment:{" "}
                      {b.payment_method === "card" && b.payment_status === "pending"
                        ? "card payment not finished"
                        : b.payment_method === "card" && b.payment_status === "failed"
                          ? "card payment didn't go through"
                          : `${b.payment_method?.replaceAll("_", " ")} · ${b.payment_status}`}
                    </small>
                  )}
                  {b.status === "expired" && (
                    <small className="text-muted">The host didn't respond before your trip date.</small>
                  )}

                  <div className="actions">
                    {canPayCard && (
                      <button className="primary-btn" disabled={busy} onClick={() => payByCard(b)}>
                        {busy ? "Opening checkout…" : "Pay by card"}
                      </button>
                    )}
                    {canPayCash && (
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
