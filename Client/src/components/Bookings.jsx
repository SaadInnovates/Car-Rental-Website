import { forwardRef, useContext, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DateRange } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import { addDays, differenceInCalendarDays, eachDayOfInterval, format } from "date-fns";
import { FaStar } from "react-icons/fa";
import { bookingsApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import { palette } from "../lib/palette";
import Button from "./ui/Button";
import "../styles/Bookings.css";

/** 'YYYY-MM-DD' → local Date at midnight (new Date('YYYY-MM-DD') would be UTC and can shift a day). */
const parseDay = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dayKey = (d) => format(d, "yyyy-MM-dd");
const money = (n) => `$${n.toFixed(2)}`;

/**
 * Booking box. `availability` comes from GET /cars/:id/availability:
 * { blocked_dates: ['YYYY-MM-DD'], booked_ranges: [{ start_date, end_date }] }.
 * Both the pickup and the return day count as rental days, like the server's pricing.
 */
const Bookings = forwardRef(function Bookings({ car, availability, cardPayments, onRangeChange }, ref) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [range, setRange] = useState({
    startDate: addDays(new Date(), 1),
    endDate: addDays(new Date(), 3),
    key: "selection",
  });
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const disabledDates = useMemo(() => {
    const days = (availability?.blocked_dates ?? []).map(parseDay);
    for (const r of availability?.booked_ranges ?? []) {
      days.push(...eachDayOfInterval({ start: parseDay(r.start_date), end: parseDay(r.end_date) }));
    }
    return days;
  }, [availability]);
  const disabledSet = useMemo(() => new Set(disabledDates.map(dayKey)), [disabledDates]);

  const price = Number(car.price_per_day) || 0;
  const days = differenceInCalendarDays(range.endDate, range.startDate) + 1;
  // Same math as the server (integer cents), so what we show is what's charged.
  const total = (Math.round(price * 100) * days) / 100;
  const rating = Number(car.rating) || 0;
  const reviews = Number(car.review_count) || 0;

  const isOwnCar = user && user.id === car.host_id;
  const unavailable = !car.is_available;

  const pick = ({ selection }) => {
    setError(null);
    const next = { ...selection, key: "selection" };
    setRange(next);
    onRangeChange?.(differenceInCalendarDays(next.endDate, next.startDate) + 1);
  };

  const handleBook = async () => {
    setError(null);
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    const picked = eachDayOfInterval({ start: range.startDate, end: range.endDate });
    if (picked.some((d) => disabledSet.has(dayKey(d)))) {
      setError("Some of these days are already taken. Pick dates without crossed-out days.");
      return;
    }
    setSaving(true);
    try {
      await bookingsApi.create({
        car_id: car.id,
        start_date: dayKey(range.startDate),
        end_date: dayKey(range.endDate),
      });
      navigate("/my-bookings", {
        state: { flash: "Request sent! The host will review it and you'll get an email when they respond." },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const label = isOwnCar
    ? "This is your car"
    : unavailable
      ? "Not taking bookings right now"
      : saving
        ? "Sending request…"
        : user
          ? "Request to book"
          : "Sign in to book";

  const dateBox = "tw:min-w-0 tw:px-3.5 tw:py-2.5";
  const dateLabel = "tw:block tw:text-[0.6875rem] tw:font-bold tw:uppercase tw:tracking-wider tw:text-text";
  const dateValue = "tw:block tw:truncate tw:text-sm tw:text-text-muted";

  return (
    <section
      ref={ref}
      id="book"
      aria-labelledby="book-price"
      className="tw:scroll-mt-24 tw:rounded-lg tw:border tw:border-border tw:bg-surface tw:p-5 tw:shadow-md tw:md:p-6"
    >
      <div className="tw:flex tw:items-baseline tw:justify-between tw:gap-3">
        <h2 id="book-price" className="tw:m-0 tw:text-base tw:font-normal tw:text-text-muted">
          <span className="tw:text-2xl tw:font-bold tw:tracking-tight tw:text-text">{money(price).replace(".00", "")}</span>{" "}
          / day
        </h2>
        {reviews > 0 && (
          <span className="tw:flex tw:items-center tw:gap-1 tw:text-sm">
            <FaStar className="tw:size-3 tw:text-primary" aria-hidden="true" />
            <span className="tw:font-semibold">{rating.toFixed(1)}</span>
            <span className="tw:text-text-muted">· {reviews} reviews</span>
          </span>
        )}
      </div>

      <div className="tw:mt-4 tw:grid tw:grid-cols-2 tw:divide-x tw:divide-border-strong tw:rounded-md tw:border tw:border-border-strong">
        <div className={dateBox}>
          <span className={dateLabel}>Pickup</span>
          <span className={dateValue}>{format(range.startDate, "EEE, MMM d")}</span>
        </div>
        <div className={dateBox}>
          <span className={dateLabel}>Return</span>
          <span className={dateValue}>{format(range.endDate, "EEE, MMM d")}</span>
        </div>
      </div>

      <div className="booking-calendar tw:mt-2" aria-label="Choose pickup and return dates">
        <DateRange
          ranges={[range]}
          onChange={pick}
          minDate={new Date()}
          maxDate={addDays(new Date(), 365)}
          disabledDates={disabledDates}
          moveRangeOnFirstSelection={false}
          rangeColors={[palette.primary]}
          color={palette.primary}
          showDateDisplay={false}
          months={1}
          direction="horizontal"
        />
      </div>

      {error && (
        <p role="alert" className="tw:mt-3 tw:mb-0 tw:rounded-md tw:bg-danger-soft tw:px-3.5 tw:py-2.5 tw:text-sm tw:text-danger">
          {error}
        </p>
      )}

      <Button
        size="lg"
        block
        className="tw:mt-4"
        onClick={handleBook}
        loading={saving}
        disabled={days < 1 || isOwnCar || unavailable}
      >
        {label}
      </Button>
      <p className="tw:mt-2.5 tw:mb-0 tw:text-center tw:text-sm tw:text-text-muted">You won't be charged yet</p>

      <dl className="tw:mt-5 tw:mb-0 tw:space-y-2.5 tw:text-[0.9375rem]">
        <div className="tw:flex tw:justify-between tw:gap-4">
          <dt className="tw:font-normal tw:text-text-muted">
            {money(price)} × {days} day{days === 1 ? "" : "s"}
          </dt>
          <dd className="tw:m-0">{money(total)}</dd>
        </div>
        <div className="tw:flex tw:justify-between tw:gap-4 tw:border-t tw:border-border tw:pt-3.5 tw:font-bold">
          <dt>Total</dt>
          <dd className="tw:m-0">{money(total)}</dd>
        </div>
      </dl>
      <p className="tw:mt-3 tw:mb-0 tw:text-xs tw:leading-relaxed tw:text-text-muted">
        {cardPayments
          ? "After the host approves, pay by card or in cash at pickup."
          : "After the host approves, you pay in cash at pickup."}
      </p>
    </section>
  );
});

export default Bookings;
