import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { bookingsApi, configApi, meApi } from "../api";
import { fallbackImage, imageOr } from "../config";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Chip from "./ui/Chip";
import { textLink } from "./ui/styles";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "pending", label: "Requested" },
  { key: "approved", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "rejected", label: "Declined" },
  { key: "expired", label: "Expired" },
];

const STATUS = {
  pending: { label: "Waiting for host", tone: "tw:bg-warning-soft tw:text-warning" },
  approved: { label: "Confirmed", tone: "tw:bg-success-soft tw:text-success" },
  completed: { label: "Completed", tone: "tw:bg-surface-alt tw:text-text" },
  cancelled: { label: "Cancelled", tone: "tw:bg-surface-alt tw:text-text-muted" },
  rejected: { label: "Declined", tone: "tw:bg-surface-alt tw:text-text-muted" },
  expired: { label: "Expired", tone: "tw:bg-surface-alt tw:text-text-muted" },
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => new Date().toLocaleDateString("en-CA");
const day = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const money = (n) => `$${Number(n).toFixed(2)}`;

/** One sentence telling the renter where this booking stands and what happens next. */
function nextStep(b, { cardPayments }) {
  const host = b.host_name?.split(" ")[0] || "The host";
  switch (b.status) {
    case "pending":
      return `${host} hasn't answered yet. You'll get an email when they do.`;
    case "approved":
      if (b.payment_status === "paid") return `Paid${b.payment_method === "card" ? " by card" : ""}. You're all set.`;
      if (b.payment_method === "card" && b.payment_status === "failed") return "Your card payment didn't go through. Try again or pay at pickup.";
      if (b.payment_method === "card" && b.payment_status === "pending") return "Your card payment wasn't finished. Try again or pay at pickup.";
      if (b.payment_method === "cash_on_pickup") return `You'll pay ${money(b.total_price)} in cash when you pick up the car.`;
      return cardPayments ? "Confirmed! Pay by card now, or choose to pay in cash at pickup." : "Confirmed! Choose cash at pickup to finish.";
    case "completed":
      return "Trip finished. Thanks for renting.";
    case "cancelled":
      return b.payment_status === "refunded" ? "Cancelled and refunded." : "This booking was cancelled.";
    case "rejected":
      return `${host} couldn't take this request. Try other dates or another car.`;
    case "expired":
      return "The host didn't respond before your trip date.";
    default:
      return "";
  }
}

function RowSkeleton() {
  const block = "tw:animate-pulse tw:rounded tw:bg-surface-alt";
  return (
    <li className="tw:flex tw:flex-col tw:gap-5 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-4 tw:sm:flex-row" aria-hidden="true">
      <div className={`${block} tw:aspect-[4/3] tw:rounded-md tw:sm:w-52`} />
      <div className="tw:flex-1 tw:space-y-3 tw:py-1">
        <div className={`${block} tw:h-5 tw:w-24 tw:rounded-pill`} />
        <div className={`${block} tw:h-5 tw:w-1/2`} />
        <div className={`${block} tw:h-4 tw:w-2/3`} />
      </div>
    </li>
  );
}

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
    document.title = "Your trips · AutoInnovates";
    configApi
      .get()
      .then((c) => setCardPayments(Boolean(c.card_payments)))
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
      setNotice({ type: "info", text: "Confirming your payment…" });
      for (let i = 0; i < 5; i++) {
        const b = await bookingsApi.get(bookingId).catch(() => null);
        if (b?.payment_status === "paid") {
          setNotice({ type: "success", text: "Payment received. You're all set for your trip." });
          await load();
          return;
        }
        await sleep(2000);
      }
      setNotice({ type: "info", text: "Payment submitted. It can take a minute to show as paid here." });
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

  const emptyText = filter === "all" ? "You haven't booked a car yet." : `No ${FILTERS.find((f) => f.key === filter).label.toLowerCase()} trips.`;

  return (
    <div className="tw:mx-auto tw:max-w-4xl tw:px-5 tw:pt-8 tw:pb-20 tw:md:px-8 tw:md:pt-10">
      <h1 className="tw:m-0 tw:text-[1.75rem] tw:font-extrabold tw:tracking-tight tw:md:text-[2rem]">Your trips</h1>

      <div className="tw:-mx-5 tw:mt-5 tw:flex tw:gap-2 tw:overflow-x-auto tw:px-5 tw:py-1 tw:[scrollbar-width:none] tw:md:mx-0 tw:md:px-0" role="group" aria-label="Filter trips">
        {FILTERS.map((f) => (
          <Chip
            key={f.key}
            active={filter === f.key}
            onClick={() => {
              setFilter(f.key);
              setPage(1);
            }}
          >
            {f.label}
          </Chip>
        ))}
      </div>

      {notice && (
        <Alert tone={notice.type} className="tw:mt-6">
          {notice.text}
        </Alert>
      )}

      <ul className="tw:m-0 tw:mt-6 tw:list-none tw:space-y-4 tw:p-0" aria-busy={loading}>
        {loading ? (
          Array.from({ length: 3 }, (_, i) => <RowSkeleton key={i} />)
        ) : bookings.length === 0 ? (
          <li className="tw:rounded-lg tw:border tw:border-dashed tw:border-border-strong tw:px-6 tw:py-14 tw:text-center">
            <i className="bi bi-calendar2-week tw:text-4xl tw:text-text-subtle" aria-hidden="true" />
            <p className="tw:mt-3 tw:mb-5 tw:text-lg tw:font-semibold">{emptyText}</p>
            <Button to="/cars">Find a car</Button>
          </li>
        ) : (
          bookings.map((b) => {
            const busy = busyId === b.id;
            const canCancel = ["pending", "approved"].includes(b.status) && b.start_date > today();
            const unpaid = b.status === "approved" && b.payment_status !== "paid";
            const cashChosen = b.payment_method === "cash_on_pickup" && b.payment_status === "pending";
            const canPayCard = unpaid && cardPayments;
            const canPayCash = unpaid && !cashChosen;
            const hasInvoice = ["approved", "completed"].includes(b.status);
            const status = STATUS[b.status] ?? { label: b.status, tone: "tw:bg-surface-alt tw:text-text" };
            const faded = ["cancelled", "rejected", "expired"].includes(b.status);

            return (
              <li key={b.id} className="tw:flex tw:flex-col tw:gap-5 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-4 tw:shadow-sm tw:sm:flex-row">
                <Link to={`/cars/${b.car_id}`} className="tw:block tw:shrink-0 tw:sm:w-52" tabIndex={-1} aria-hidden="true">
                  <img
                    src={imageOr(b.image_url)}
                    onError={fallbackImage()}
                    alt=""
                    className={`tw:aspect-[4/3] tw:w-full tw:rounded-md tw:bg-surface-alt tw:object-cover ${faded ? "tw:opacity-60 tw:grayscale" : ""}`}
                  />
                </Link>

                <div className="tw:flex tw:min-w-0 tw:flex-1 tw:flex-col">
                  <div className="tw:flex tw:flex-wrap tw:items-start tw:justify-between tw:gap-x-4 tw:gap-y-2">
                    <div className="tw:min-w-0">
                      <span className={`tw:inline-block tw:rounded-pill tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-bold ${status.tone}`}>
                        {status.label}
                      </span>
                      <h2 className="tw:mt-2 tw:mb-0 tw:text-lg tw:font-bold">
                        <Link to={`/cars/${b.car_id}`} className="tw:text-text tw:no-underline tw:hover:underline">
                          {b.brand} {b.model}
                        </Link>
                      </h2>
                      <p className="tw:m-0 tw:text-sm tw:text-text-muted">
                        {b.city} · Hosted by {b.host_name}
                      </p>
                    </div>
                    <p className="tw:m-0 tw:text-right">
                      <span className="tw:block tw:text-lg tw:font-bold">{money(b.total_price)}</span>
                      <span className="tw:text-sm tw:text-text-muted">
                        {b.days} day{b.days === 1 ? "" : "s"}
                      </span>
                    </p>
                  </div>

                  <p className="tw:mt-3 tw:mb-0 tw:flex tw:items-center tw:gap-2 tw:font-medium">
                    <i className="bi bi-calendar3 tw:text-text-muted" aria-hidden="true" />
                    {day(b.start_date)} – {day(b.end_date)}
                  </p>
                  <p className="tw:mt-1 tw:mb-0 tw:text-sm tw:text-text-muted">{nextStep(b, { cardPayments })}</p>

                  {(canPayCard || canPayCash || hasInvoice || canCancel) && (
                    <div className="tw:mt-4 tw:flex tw:flex-wrap tw:items-center tw:gap-2 tw:sm:mt-auto tw:sm:pt-4">
                      {canPayCard && (
                        <Button size="sm" loading={busy} onClick={() => payByCard(b)}>
                          Pay by card
                        </Button>
                      )}
                      {canPayCash && (
                        <Button
                          size="sm"
                          variant={canPayCard ? "secondary" : "primary"}
                          disabled={busy}
                          onClick={() => run(b.id, () => bookingsApi.pay(b.id, "cash_on_pickup"), "Noted: you'll pay in cash at pickup.")}
                        >
                          Pay at pickup
                        </Button>
                      )}
                      {hasInvoice && (
                        <Button size="sm" variant="secondary" disabled={busy} onClick={() => run(b.id, () => bookingsApi.downloadInvoice(b.id))}>
                          <i className="bi bi-download" aria-hidden="true" /> Invoice
                        </Button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => cancel(b)}
                          className={`${textLink} tw:ml-auto tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:disabled:opacity-50`}
                        >
                          Cancel booking
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </li>
            );
          })
        )}
      </ul>

      {meta && meta.totalPages > 1 && (
        <nav className="tw:mt-10 tw:flex tw:items-center tw:justify-center tw:gap-4" aria-label="Pages">
          <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
            <i className="bi bi-chevron-left" aria-hidden="true" /> Previous
          </Button>
          <span className="tw:text-sm tw:text-text-muted">
            Page {meta.page} of {meta.totalPages}
          </span>
          <Button variant="secondary" size="sm" disabled={page >= meta.totalPages || loading} onClick={() => setPage((p) => p + 1)}>
            Next <i className="bi bi-chevron-right" aria-hidden="true" />
          </Button>
        </nav>
      )}
    </div>
  );
};

export default MyBookingsPage;
