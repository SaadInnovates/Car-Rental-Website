import React, { useState, useMemo, useEffect } from "react";
import { DateRangePicker } from "react-date-range";
import "react-date-range/dist/styles.css";
import "react-date-range/dist/theme/default.css";
import { format, addDays, differenceInDays } from "date-fns";
import axios from "axios";
import "../styles/Bookings.css";

const API_BASE = "http://localhost:5000/api";

const Bookings = ({ car, pricePerDay, unavailableDates }) => {
  const [dateRange, setDateRange] = useState({
    startDate: addDays(new Date(), 1),
    endDate: addDays(new Date(), 4),
    key: "selection",
  });

  const [message, setMessage] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const price = Number(pricePerDay) || 0;

  // Debug: Log what dates are received
  useEffect(() => {
    console.log("Unavailable dates received:", unavailableDates);
  }, [unavailableDates]);

  // Properly convert unavailable dates for the date picker
  const disabledDates = useMemo(() => {
    if (!Array.isArray(unavailableDates)) {
      console.log("unavailableDates is not an array:", unavailableDates);
      return [];
    }

    console.log("Processing unavailable dates:", unavailableDates);

    const dates = [];
    for (const dateStr of unavailableDates) {
      try {
        if (dateStr instanceof Date) {
          // If it's already a Date object
          const date = new Date(dateStr);
          date.setHours(0, 0, 0, 0);
          dates.push(date);
        } else if (typeof dateStr === "string") {
          // Parse ISO string or date string
          const date = new Date(dateStr);

          // Check if date is valid
          if (isNaN(date.getTime())) {
            console.warn("Invalid date string:", dateStr);
            continue;
          }

          // Reset time to avoid timezone issues
          date.setHours(0, 0, 0, 0);
          dates.push(date);
        } else if (dateStr && typeof dateStr === "object" && dateStr.toDate) {
          // Handle Firebase timestamp or similar
          const date = new Date(dateStr.toDate());
          date.setHours(0, 0, 0, 0);
          dates.push(date);
        }
      } catch (error) {
        console.error("Error parsing date:", dateStr, error);
      }
    }

    console.log("Processed disabled dates:", dates);
    return dates;
  }, [unavailableDates]);

  // Fix dateRange to ensure Date objects
  const selectionRange = useMemo(() => {
    let startDate, endDate;

    if (dateRange.startDate instanceof Date) {
      startDate = new Date(dateRange.startDate);
    } else {
      startDate = new Date(dateRange.startDate);
    }

    if (dateRange.endDate instanceof Date) {
      endDate = new Date(dateRange.endDate);
    } else {
      endDate = new Date(dateRange.endDate);
    }

    // Reset times
    startDate.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    return {
      startDate,
      endDate,
      key: "selection",
    };
  }, [dateRange]);

  const calculateTotal = () => {
    const startDate = selectionRange.startDate;
    const endDate = selectionRange.endDate;

    if (!startDate || !endDate) return { days: 0, total: 0 };

    const days = differenceInDays(endDate, startDate) + 1;
    if (days <= 0) return { days: 0, total: 0 };

    const subtotal = days * price;
    const serviceFee = subtotal * 0.1;
    const tax = subtotal * 0.08;
    return {
      days,
      subtotal,
      serviceFee,
      tax,
      total: subtotal + serviceFee + tax,
    };
  };

  const totals = calculateTotal();

  // Function to check if a date is disabled
  const isDateDisabled = (date) => {
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);

    return disabledDates.some((disabledDate) => {
      const d = new Date(disabledDate);
      d.setHours(0, 0, 0, 0);
      return d.getTime() === checkDate.getTime();
    });
  };

  const handleBookNow = async () => {
    if (!car || totals.days === 0) {
      setMessage("Please select valid dates");
      return;
    }

    // Check if selected range includes disabled dates
    const startDate = selectionRange.startDate;
    const endDate = selectionRange.endDate;

    for (
      let d = new Date(startDate);
      d <= endDate;
      d.setDate(d.getDate() + 1)
    ) {
      if (isDateDisabled(d)) {
        setMessage(
          "Selected dates include unavailable dates. Please choose different dates."
        );
        return;
      }
    }

    setIsSaving(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setMessage("Please login to make a booking");
        setIsSaving(false);
        return;
      }

      const bookingData = {
        car_id: car.id,
        start_date: format(startDate, "yyyy-MM-dd"),
        end_date: format(endDate, "yyyy-MM-dd"),
        total_amount: totals.total,
      };

      await axios.post(`${API_BASE}/bookings`, bookingData, {
        headers: { Authorization: `Bearer ${token}` },
      });

      alert(
        "Booking saved successfully! We will send you an email to confirm the delivery."
      );

      // Refresh the page or update state to reflect new booking
      window.location.reload();
    } catch (error) {
      console.error("Booking error:", error);
      setMessage(
        error?.response?.data?.message || error.message || "Booking failed"
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="booking-widget">
      <div className="date-range-container">
        <DateRangePicker
          ranges={[selectionRange]}
          onChange={(ranges) => {
            const newRange = ranges.selection;
            setDateRange({
              startDate: newRange.startDate,
              endDate: newRange.endDate,
              key: "selection",
            });
          }}
          minDate={new Date()}
          disabledDates={disabledDates}
          moveRangeOnFirstSelection={false}
          rangeColors={["#FF5A5F"]}
          months={1} // Only show 1 month
          direction="horizontal" // horizontal layout
        />
      </div>

      <div className="booking-summary">
        <div className="summary-row">
          <span>
            ${price.toFixed(2)} × {totals.days} days
          </span>
          <span>${totals.subtotal.toFixed(2)}</span>
        </div>
        <div className="summary-row">
          <span>Service fee</span>
          <span>${totals.serviceFee.toFixed(2)}</span>
        </div>
        <div className="summary-row">
          <span>Tax</span>
          <span>${totals.tax.toFixed(2)}</span>
        </div>
        <div className="summary-row total">
          <span>Total</span>
          <span>${totals.total.toFixed(2)}</span>
        </div>
      </div>

      {message && (
        <div
          className={`booking-message ${
            message.includes("success") ? "success" : "error"
          }`}
        >
          {message}
        </div>
      )}

      <button
        className="book-now-button"
        onClick={handleBookNow}
        disabled={isSaving || totals.days === 0}
      >
        {isSaving ? "Saving..." : "Book Now"}
      </button>
    </div>
  );
};

export default Bookings;
