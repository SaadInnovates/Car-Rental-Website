import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { DateRange } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import { addDays, format } from "date-fns";
import { hostApi } from "../api";
import { fallbackImage, imageOr } from "../config";
import { AuthContext } from "../context/AuthContext";
import { palette } from "../lib/palette";
import Alert from "./ui/Alert";
import Button from "./ui/Button";
import Chip from "./ui/Chip";
import Sheet from "./ui/Sheet";
import { textLink } from "./ui/styles";
import "../styles/Bookings.css";

/** 'YYYY-MM-DD' ↔ local Date (avoids the UTC off-by-one of new Date('YYYY-MM-DD')). */
const parseDay = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dayKey = (d) => format(d, "yyyy-MM-dd");
const today = () => dayKey(new Date());
const day = (s) => format(parseDay(s), "EEE, MMM d");
const money = (n, digits = 2) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
const first = (name) => name?.split(" ")[0] || "The renter";

const sectionTitle = "tw:m-0 tw:text-xl tw:font-bold tw:tracking-tight";
const card = "tw:rounded-lg tw:border tw:border-border tw:bg-surface";

/** Group sorted 'YYYY-MM-DD' strings into runs of consecutive days. */
function toRanges(days) {
  const out = [];
  for (const d of [...days].sort()) {
    const last = out[out.length - 1];
    if (last && dayKey(addDays(parseDay(last.end), 1)) === d) last.end = d;
    else out.push({ start: d, end: d });
  }
  return out;
}

function paymentText(b) {
  if (b.payment_status === "paid") return b.payment_method === "card" ? "Paid by card" : "Paid";
  if (b.payment_method === "cash_on_pickup") return `Cash at pickup: collect ${money(b.total_price)}`;
  return "Not paid yet";
}

/* ---------------- stats & chart ---------------- */

function Stat({ label, value, highlight }) {
  return (
    <div className={`${card} tw:p-4 tw:md:p-5 ${highlight ? "tw:border-primary tw:bg-primary-soft" : ""}`}>
      <p className="tw:m-0 tw:text-sm tw:text-text-muted">{label}</p>
      <p className="tw:mt-1 tw:mb-0 tw:text-2xl tw:font-extrabold tw:tracking-tight tw:md:text-[1.75rem]">{value}</p>
    </div>
  );
}

/** Bar per month for the last 12 months, with hover values and a table view. */
function EarningsChart({ rows }) {
  const months = useMemo(() => {
    const byKey = new Map(rows.map((r) => [r.month, r]));
    const now = new Date();
    return Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const key = format(d, "yyyy-MM");
      const r = byKey.get(key);
      return { key, short: format(d, "MMM"), long: format(d, "MMMM yyyy"), total: Number(r?.total ?? 0), trips: Number(r?.trips ?? 0) };
    });
  }, [rows]);
  const max = Math.max(...months.map((m) => m.total));
  const sum = months.reduce((a, m) => a + m.total, 0);

  if (max === 0) {
    return (
      <p className="tw:m-0 tw:rounded-lg tw:border tw:border-dashed tw:border-border-strong tw:px-6 tw:py-10 tw:text-center tw:text-text-muted">
        Earnings show up here once a trip is marked completed.
      </p>
    );
  }

  return (
    <figure className={`${card} tw:m-0 tw:p-5`}>
      <figcaption className="tw:flex tw:flex-wrap tw:items-baseline tw:justify-between tw:gap-2">
        <span className="tw:font-semibold">Earnings by month</span>
        <span className="tw:text-sm tw:text-text-muted">{money(sum, 0)} from completed trips in the last 12 months</span>
      </figcaption>

      <div className="tw:relative tw:mt-6 tw:h-48" aria-hidden="true">
        <div className="tw:absolute tw:inset-x-0 tw:top-0 tw:border-t tw:border-dashed tw:border-border" />
        <span className="tw:absolute tw:-top-5 tw:right-0 tw:text-xs tw:text-text-muted">Best month: {money(max, 0)}</span>
        <div className="tw:absolute tw:inset-0 tw:flex tw:items-end tw:gap-0.5 tw:border-b tw:border-border-strong">
          {months.map((m) => (
            <div key={m.key} className="tw:group tw:relative tw:flex tw:h-full tw:flex-1 tw:items-end tw:justify-center">
              <div
                className="tw:w-full tw:max-w-10 tw:rounded-t tw:bg-chart tw:transition-opacity tw:duration-150 tw:group-hover:opacity-80"
                style={{ height: m.total ? `max(${(m.total / max) * 100}%, 4px)` : 0 }}
              />
              <div className="tw:pointer-events-none tw:absolute tw:bottom-full tw:z-10 tw:mb-2 tw:hidden tw:rounded-sm tw:bg-inverse tw:px-2.5 tw:py-1.5 tw:text-xs tw:whitespace-nowrap tw:text-on-inverse tw:shadow-md tw:group-hover:block">
                <strong>{m.long}</strong>
                <br />
                {money(m.total)} · {m.trips} trip{m.trips === 1 ? "" : "s"}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="tw:mt-2 tw:flex tw:gap-0.5" aria-hidden="true">
        {months.map((m, i) => (
          <span key={m.key} className={`tw:flex-1 tw:text-center tw:text-[0.6875rem] tw:text-text-muted ${i % 2 ? "tw:max-sm:invisible" : ""}`}>
            {m.short}
          </span>
        ))}
      </div>

      <details className="tw:mt-4 tw:text-sm">
        <summary className="tw:cursor-pointer tw:font-semibold">Show the numbers</summary>
        <table className="tw:mt-3 tw:w-full tw:text-left">
          <thead>
            <tr className="tw:text-text-muted">
              <th className="tw:py-1 tw:font-medium">Month</th>
              <th className="tw:py-1 tw:text-right tw:font-medium">Trips</th>
              <th className="tw:py-1 tw:text-right tw:font-medium">Earned</th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <tr key={m.key} className="tw:border-t tw:border-border">
                <td className="tw:py-1.5">{m.long}</td>
                <td className="tw:py-1.5 tw:text-right">{m.trips}</td>
                <td className="tw:py-1.5 tw:text-right">{money(m.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

/* ---------------- bookings ---------------- */

function BookingRow({ b, busy, onAction }) {
  const started = b.start_date <= today();
  return (
    <li className={`${card} tw:flex tw:flex-col tw:gap-4 tw:p-4 tw:sm:flex-row tw:sm:items-center`}>
      <img
        src={imageOr(b.image_url)}
        onError={fallbackImage()}
        alt=""
        className="tw:hidden tw:size-16 tw:shrink-0 tw:rounded-md tw:bg-surface-alt tw:object-cover tw:sm:block"
      />
      <div className="tw:min-w-0 tw:flex-1">
        <p className="tw:m-0 tw:font-semibold">
          {b.renter_name} · {b.brand} {b.model}
        </p>
        <p className="tw:m-0 tw:text-sm tw:text-text-muted">
          {day(b.start_date)} – {day(b.end_date)} · {b.days} day{b.days === 1 ? "" : "s"} · {money(b.total_price)}
        </p>
        {b.status === "approved" && <p className="tw:mt-1 tw:mb-0 tw:text-sm">{paymentText(b)}</p>}
      </div>
      <div className="tw:flex tw:shrink-0 tw:flex-wrap tw:gap-2">
        {b.status === "pending" && (
          <>
            <Button size="sm" loading={busy} onClick={() => onAction(b, "approve")}>
              Approve
            </Button>
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => onAction(b, "reject")}>
              Decline
            </Button>
          </>
        )}
        {b.status === "approved" &&
          (started ? (
            <Button size="sm" variant="secondary" loading={busy} onClick={() => onAction(b, "complete")}>
              Mark trip completed
            </Button>
          ) : (
            <span className="tw:text-sm tw:text-text-muted">Starts {format(parseDay(b.start_date), "MMM d")}</span>
          ))}
        {!["pending", "approved"].includes(b.status) && (
          <span className="tw:rounded-pill tw:bg-surface-alt tw:px-2.5 tw:py-0.5 tw:text-xs tw:font-bold tw:capitalize">
            {b.status === "rejected" ? "Declined" : b.status}
          </span>
        )}
      </div>
    </li>
  );
}

const TRIP_FILTERS = [
  { key: "upcoming", label: "Upcoming", test: (b) => b.status === "approved" },
  { key: "past", label: "Completed", test: (b) => b.status === "completed" },
  { key: "other", label: "Declined & cancelled", test: (b) => ["rejected", "cancelled", "expired"].includes(b.status) },
];

/* ---------------- cars ---------------- */

function CarRow({ car, busy, onToggle, onDates, onDelete }) {
  return (
    <li className={`${card} tw:flex tw:flex-col tw:gap-4 tw:p-4 tw:sm:flex-row`}>
      <img
        src={imageOr(car.image_url)}
        onError={fallbackImage()}
        alt=""
        className={`tw:aspect-[4/3] tw:w-full tw:shrink-0 tw:rounded-md tw:bg-surface-alt tw:object-cover tw:sm:w-40 ${car.is_available ? "" : "tw:opacity-60"}`}
      />
      <div className="tw:flex tw:min-w-0 tw:flex-1 tw:flex-col">
        <div className="tw:flex tw:items-start tw:justify-between tw:gap-3">
          <div className="tw:min-w-0">
            <h3 className="tw:m-0 tw:text-base tw:font-bold">
              <Link to={`/cars/${car.id}`} className="tw:text-text tw:no-underline tw:hover:underline">
                {car.brand} {car.model}
              </Link>
            </h3>
            <p className="tw:m-0 tw:text-sm tw:text-text-muted">
              {[car.year, car.city].filter(Boolean).join(" · ")}
              {car.review_count > 0 && ` · ★ ${Number(car.rating).toFixed(1)} (${car.review_count})`}
              {car.total_trips > 0 && ` · ${car.total_trips} trip${car.total_trips === 1 ? "" : "s"}`}
            </p>
          </div>
          <p className="tw:m-0 tw:shrink-0 tw:text-right">
            <span className="tw:font-bold">{money(car.price_per_day, 0)}</span>
            <span className="tw:text-sm tw:text-text-muted"> / day</span>
          </p>
        </div>
        <p className="tw:mt-2 tw:mb-0 tw:flex tw:items-center tw:gap-2 tw:text-sm">
          <span className={`tw:size-2 tw:rounded-pill ${car.is_available ? "tw:bg-success" : "tw:bg-text-subtle"}`} aria-hidden="true" />
          {car.is_available ? "Listed: renters can book it" : "Paused: hidden from search"}
        </p>
        <div className="tw:mt-4 tw:flex tw:flex-wrap tw:items-center tw:gap-2 tw:sm:mt-auto tw:sm:pt-4">
          <Button size="sm" variant="secondary" to={`/host/edit-car/${car.id}`}>
            Edit
          </Button>
          <Button size="sm" variant="secondary" onClick={() => onDates(car)}>
            Block dates
          </Button>
          <Button size="sm" variant="ghost" loading={busy} onClick={() => onToggle(car)}>
            {car.is_available ? "Pause listing" : "List again"}
          </Button>
          <button
            type="button"
            onClick={() => onDelete(car)}
            className={`${textLink} tw:ml-auto tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm`}
          >
            Delete
          </button>
        </div>
      </div>
    </li>
  );
}

function BlockDates({ car, onClose }) {
  const [blocked, setBlocked] = useState(null); // 'YYYY-MM-DD'[]
  const [range, setRange] = useState({ startDate: new Date(), endDate: new Date(), key: "selection" });
  const [picked, setPicked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    hostApi
      .blockedDates(car.id)
      .then(setBlocked)
      .catch((err) => setError(err.message));
  }, [car.id]);

  const act = async (fn) => {
    setBusy(true);
    setError("");
    try {
      setBlocked(await fn());
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const block = () =>
    act(async () => {
      const next = await hostApi.blockDates(car.id, dayKey(range.startDate), dayKey(range.endDate));
      setPicked(false);
      return next;
    });

  const unblock = (r) =>
    act(async () => {
      let next = blocked;
      for (let d = parseDay(r.start); dayKey(d) <= r.end; d = addDays(d, 1)) next = await hostApi.unblockDate(car.id, dayKey(d));
      return next;
    });

  const upcoming = toRanges((blocked ?? []).filter((d) => d >= today()));
  const nights = Math.round((range.endDate - range.startDate) / 864e5) + 1;

  return (
    <Sheet
      title={`Block dates · ${car.brand} ${car.model}`}
      onClose={onClose}
      footer={
        <div className="tw:flex tw:items-center tw:justify-between tw:gap-3">
          <span className="tw:text-sm tw:text-text-muted">
            {picked ? `${format(range.startDate, "MMM d")} – ${format(range.endDate, "MMM d")} · ${nights} day${nights === 1 ? "" : "s"}` : "Pick the days on the calendar"}
          </span>
          <Button onClick={block} loading={busy} disabled={!picked}>
            Block these dates
          </Button>
        </div>
      }
    >
      <p className="tw:mt-0 tw:mb-4 tw:text-[0.9375rem] tw:text-text-muted">Renters can't book blocked days. Days with a confirmed booking can't be blocked.</p>
      {error && (
        <Alert tone="error" className="tw:mb-4">
          {error}
        </Alert>
      )}
      <div className="booking-calendar">
        <DateRange
          ranges={[range]}
          onChange={({ selection }) => {
            setRange(selection);
            setPicked(true);
          }}
          minDate={new Date()}
          maxDate={addDays(new Date(), 365)}
          disabledDates={(blocked ?? []).map(parseDay)}
          moveRangeOnFirstSelection={false}
          rangeColors={[palette.primary]}
          color={palette.primary}
          showDateDisplay={false}
          months={1}
          direction="horizontal"
        />
      </div>
      <h3 className="tw:mt-6 tw:mb-2 tw:text-base tw:font-bold">Blocked</h3>
      {blocked === null ? (
        <p className="tw:m-0 tw:text-sm tw:text-text-muted">Loading…</p>
      ) : upcoming.length === 0 ? (
        <p className="tw:m-0 tw:text-sm tw:text-text-muted">Nothing blocked. The car is open on every day that isn't booked.</p>
      ) : (
        <ul className="tw:m-0 tw:list-none tw:divide-y tw:divide-border tw:p-0">
          {upcoming.map((r) => (
            <li key={r.start} className="tw:flex tw:items-center tw:justify-between tw:py-2.5">
              <span>{r.start === r.end ? day(r.start) : `${day(r.start)} – ${day(r.end)}`}</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => unblock(r)}
                className={`${textLink} tw:border-0 tw:bg-transparent tw:p-0 tw:text-sm tw:disabled:opacity-50`}
              >
                Unblock
              </button>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

function DeleteCar({ car, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      await hostApi.deleteCar(car.id);
      onDeleted(car);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <Sheet
      title="Delete this car?"
      onClose={onClose}
      footer={
        <div className="tw:flex tw:justify-end tw:gap-3">
          <Button variant="ghost" onClick={onClose}>
            Keep it
          </Button>
          <Button variant="danger" loading={busy} onClick={remove}>
            Delete car
          </Button>
        </div>
      }
    >
      <p className="tw:m-0">
        The {car.brand} {car.model} will disappear from search and from your cars. Past trips stay in your records. A car with a
        confirmed trip coming up can't be deleted; if you only want a break, pause the listing instead.
      </p>
      {error && (
        <Alert tone="error" className="tw:mt-4">
          {error}
        </Alert>
      )}
    </Sheet>
  );
}

/* ---------------- page ---------------- */

const HostDashboard = () => {
  const { user } = useContext(AuthContext);
  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState(null); // { tone, text }
  const [busy, setBusy] = useState(null);
  const [tripFilter, setTripFilter] = useState("upcoming");
  const [datesFor, setDatesFor] = useState(null);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    document.title = "Hosting · AutoInnovates";
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [dash, carPage, bookingPage] = await Promise.all([
        hostApi.dashboard(),
        hostApi.cars({ limit: 100 }),
        hostApi.bookings({ limit: 50 }),
      ]);
      setStats(dash.stats);
      setMonthly(dash.monthly_earnings);
      setCars(carPage.data);
      setBookings(bookingPage.data);
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const run = async (key, fn, success) => {
    setBusy(key);
    setNotice(null);
    try {
      await fn();
      if (success) setNotice({ tone: "success", text: success });
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
    } finally {
      setBusy(null);
    }
  };

  // Approving can auto-decline overlapping requests and changes the stats, so reload everything.
  const bookingAction = (b, action) =>
    run(
      `booking-${b.id}`,
      async () => {
        await hostApi.bookingAction(b.id, action);
        await loadAll();
      },
      {
        approve: `Approved. ${first(b.renter_name)} can now pay and pick up the car on ${format(parseDay(b.start_date), "MMM d")}.`,
        reject: `Request from ${first(b.renter_name)} declined.`,
        complete: "Trip marked completed. It now counts toward your earnings.",
      }[action]
    );

  const toggleCar = (car) =>
    run(`car-${car.id}`, async () => {
      const updated = await hostApi.updateCar(car.id, { is_available: !car.is_available });
      setCars((prev) => prev.map((c) => (c.id === car.id ? { ...c, ...updated } : c)));
    });

  const pending = bookings.filter((b) => b.status === "pending");
  const filter = TRIP_FILTERS.find((f) => f.key === tripFilter);
  const trips = bookings.filter(filter.test);

  if (loading) {
    return (
      <div className="tw:mx-auto tw:max-w-5xl tw:px-5 tw:pt-10 tw:md:px-8" aria-busy="true">
        <div className="tw:h-9 tw:w-48 tw:animate-pulse tw:rounded tw:bg-surface-alt" />
        <div className="tw:mt-8 tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="tw:h-24 tw:animate-pulse tw:rounded-lg tw:bg-surface-alt" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="tw:mx-auto tw:max-w-5xl tw:px-5 tw:pt-8 tw:pb-20 tw:md:px-8 tw:md:pt-10">
      <div className="tw:flex tw:flex-wrap tw:items-end tw:justify-between tw:gap-4">
        <div>
          <h1 className="tw:m-0 tw:text-[1.75rem] tw:font-extrabold tw:tracking-tight tw:md:text-[2rem]">Hosting</h1>
          <p className="tw:mt-1 tw:mb-0 tw:text-text-muted">Welcome back, {first(user?.name)}.</p>
        </div>
        <Button to="/host/add-car">
          <i className="bi bi-plus-lg" aria-hidden="true" /> Add a car
        </Button>
      </div>

      {notice && (
        <Alert tone={notice.tone} className="tw:mt-6">
          {notice.text}
        </Alert>
      )}

      <div className="tw:mt-6 tw:grid tw:grid-cols-2 tw:gap-3 tw:md:grid-cols-4">
        <Stat label="Requests waiting" value={stats?.pending_requests ?? 0} highlight={(stats?.pending_requests ?? 0) > 0} />
        <Stat label="Upcoming trips" value={stats?.upcoming_trips ?? 0} />
        <Stat label="Completed trips" value={stats?.completed_trips ?? 0} />
        <Stat label="Total earned" value={money(stats?.lifetime_earnings ?? 0, 0)} />
      </div>

      <section className="tw:mt-12" aria-labelledby="requests-h">
        <h2 id="requests-h" className={sectionTitle}>
          Requests{pending.length > 0 && <span className="tw:text-text-muted"> · {pending.length}</span>}
        </h2>
        {pending.length > 0 && (
          <p className="tw:mt-1 tw:mb-0 tw:text-sm tw:text-text-muted">
            Answer before the trip date or the request expires. Approving declines other requests for the same days.
          </p>
        )}
        <ul className="tw:m-0 tw:mt-4 tw:list-none tw:space-y-3 tw:p-0">
          {pending.length === 0 ? (
            <li className="tw:rounded-lg tw:border tw:border-dashed tw:border-border-strong tw:px-6 tw:py-8 tw:text-center tw:text-text-muted">
              No requests waiting right now.
            </li>
          ) : (
            pending.map((b) => <BookingRow key={b.id} b={b} busy={busy === `booking-${b.id}`} onAction={bookingAction} />)
          )}
        </ul>
      </section>

      <section className="tw:mt-12" aria-labelledby="trips-h">
        <h2 id="trips-h" className={sectionTitle}>
          Trips
        </h2>
        <div className="tw:-mx-5 tw:mt-4 tw:flex tw:gap-2 tw:overflow-x-auto tw:px-5 tw:py-1 tw:[scrollbar-width:none] tw:md:mx-0 tw:md:px-0" role="group" aria-label="Filter trips">
          {TRIP_FILTERS.map((f) => (
            <Chip key={f.key} active={tripFilter === f.key} onClick={() => setTripFilter(f.key)}>
              {f.label}
            </Chip>
          ))}
        </div>
        <ul className="tw:m-0 tw:mt-4 tw:list-none tw:space-y-3 tw:p-0">
          {trips.length === 0 ? (
            <li className="tw:rounded-lg tw:border tw:border-dashed tw:border-border-strong tw:px-6 tw:py-8 tw:text-center tw:text-text-muted">
              No {filter.label.toLowerCase()} trips.
            </li>
          ) : (
            trips.map((b) => <BookingRow key={b.id} b={b} busy={busy === `booking-${b.id}`} onAction={bookingAction} />)
          )}
        </ul>
      </section>

      <section className="tw:mt-12" aria-labelledby="cars-h">
        <h2 id="cars-h" className={sectionTitle}>
          Your cars{cars.length > 0 && <span className="tw:text-text-muted"> · {cars.length}</span>}
        </h2>
        {cars.length === 0 ? (
          <div className="tw:mt-4 tw:rounded-lg tw:border tw:border-dashed tw:border-border-strong tw:px-6 tw:py-12 tw:text-center">
            <i className="bi bi-car-front tw:text-4xl tw:text-text-subtle" aria-hidden="true" />
            <p className="tw:mt-3 tw:mb-5 tw:text-lg tw:font-semibold">List your first car to start earning.</p>
            <Button to="/host/add-car">Add a car</Button>
          </div>
        ) : (
          <ul className="tw:m-0 tw:mt-4 tw:grid tw:list-none tw:gap-3 tw:p-0 tw:lg:grid-cols-2">
            {cars.map((car) => (
              <CarRow
                key={car.id}
                car={car}
                busy={busy === `car-${car.id}`}
                onToggle={toggleCar}
                onDates={setDatesFor}
                onDelete={setDeleting}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="tw:mt-12" aria-labelledby="earnings-h">
        <h2 id="earnings-h" className={`${sectionTitle} tw:mb-4`}>
          Earnings
        </h2>
        <EarningsChart rows={monthly} />
      </section>

      {datesFor && <BlockDates car={datesFor} onClose={() => setDatesFor(null)} />}
      {deleting && (
        <DeleteCar
          car={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={(car) => {
            setDeleting(null);
            setCars((prev) => prev.filter((c) => c.id !== car.id));
            setNotice({ tone: "success", text: `${car.brand} ${car.model} deleted.` });
          }}
        />
      )}
    </div>
  );
};

export default HostDashboard;
