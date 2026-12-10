import { useContext, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DateRangePicker } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import { addDays, differenceInCalendarDays, eachDayOfInterval, format } from "date-fns";
import { bookingsApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import "../styles/Bookings.css";

import { palette } from "../lib/palette";
/** 'YYYY-MM-DD' → local Date at midnight (new Date('YYYY-MM-DD') would be UTC and can shift a day). */
const parseDay = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dayKey = (d) => format(d, "yyyy-MM-dd");

/**
 * Booking request widget. `availability` comes from GET /cars/:id/availability:
 * { blocked_dates: ['YYYY-MM-DD'], booked_ranges: [{ start_date, end_date }] }.
 */
const Bookings = ({ car, availability }) => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const [range, setRange] = useState({
    startDate: addDays(new Date(), 1),
    endDate: addDays(new Date(), 3),
    key: "selection",
  });
  const [message, setMessage] = useState(null); // { type: 'error' | 'success', text }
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

  const isOwnCar = user && user.id === car.host_id;

  const handleBook = async () => {
    setMessage(null);
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }
    const picked = eachDayOfInterval({ start: range.startDate, end: range.endDate });
    if (picked.some((d) => disabledSet.has(dayKey(d)))) {
      setMessage({ type: "error", text: "Some of the selected days are unavailable. Please choose other dates." });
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
      setMessage({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="booking-widget">
      <div className="date-range-container">
        <DateRangePicker
          ranges={[range]}
          onChange={({ selection }) => setRange({ ...selection, key: "selection" })}
          minDate={new Date()}
          maxDate={addDays(new Date(), 365)}
          disabledDates={disabledDates}
          moveRangeOnFirstSelection={false}
          rangeColors={[palette.primary]}
          color={palette.primary}
          months={1}
          direction="horizontal"
        />
      </div>

      <div className="booking-summary">
        <div className="summary-row">
          <span>
            ${price.toFixed(2)} × {days} day{days === 1 ? "" : "s"}
          </span>
          <span>${total.toFixed(2)}</span>
        </div>
        <div className="summary-row total">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
        <small className="text-muted">You pay in cash at pickup. Nothing is charged now.</small>
      </div>

      {message && <div className={`booking-message ${message.type}`}>{message.text}</div>}

      <button
        className="book-now-button"
        onClick={handleBook}
        disabled={saving || days < 1 || isOwnCar || !car.is_available}
      >
        {isOwnCar
          ? "This is your car"
          : !car.is_available
            ? "Not accepting bookings"
            : saving
              ? "Sending request..."
              : user
                ? "Request to book"
                : "Sign in to book"}
      </button>
    </div>
  );
};

export default Bookings;
