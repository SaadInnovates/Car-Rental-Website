// Imports remain the same as before
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from "chart.js";
import { Bar } from "react-chartjs-2";
ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

import { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { hostApi } from "../api";
import "../styles/HostDashboard.css";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import { palette } from "../lib/palette";
/** 'YYYY-MM-DD' ↔ local Date (avoids the UTC off-by-one of new Date('YYYY-MM-DD')). */
const parseDay = (s) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const dayKey = (d) => format(d, "yyyy-MM-dd");

const HostDashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState(null);
  const [monthlyEarnings, setMonthlyEarnings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(null);

  const [selectedCar, setSelectedCar] = useState(null);
  const [blockedDates, setBlockedDates] = useState([]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [showBlockPanel, setShowBlockPanel] = useState(false);

  const formatDate = (d) =>
    parseDay(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

  /* ================= LOAD ================= */
  const loadAll = useCallback(async () => {
    try {
      const [dash, carPage, bookingPage] = await Promise.all([
        hostApi.dashboard(),
        hostApi.cars({ limit: 100 }),
        hostApi.bookings({ limit: 50 }),
      ]);
      setStats(dash.stats);
      setMonthlyEarnings(dash.monthly_earnings);
      setCars(carPage.data);
      setBookings(bookingPage.data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const run = async (key, fn) => {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(null);
    }
  };

  /* ================= CAR ACTIONS ================= */
  const toggleAvailability = (carId, current) =>
    run(`car-${carId}`, async () => {
      const updated = await hostApi.updateCar(carId, { is_available: !current });
      setCars((prev) => prev.map((c) => (c.id === carId ? { ...c, ...updated } : c)));
    });

  const deleteCar = (carId) => {
    if (!window.confirm("Delete this car and its photos permanently?")) return;
    run(`car-${carId}`, async () => {
      await hostApi.deleteCar(carId);
      setCars((prev) => prev.filter((c) => c.id !== carId));
      if (selectedCar?.id === carId) setShowBlockPanel(false);
    });
  };

  /* ================= BOOKING ACTIONS ================= */
  // approve can auto-decline overlapping requests and changes stats, so reload everything.
  const updateBookingStatus = (bookingId, action) =>
    run(`booking-${bookingId}`, async () => {
      await hostApi.bookingAction(bookingId, action);
      await loadAll();
    });

  /* ================= BLOCK/UNBLOCK DATES ================= */
  const fetchBlockedDates = (carId) =>
    run(`car-${carId}`, async () => {
      setSelectedCar(cars.find((c) => c.id === carId));
      setBlockedDates((await hostApi.blockedDates(carId)).map(parseDay));
      setShowBlockPanel(true);
    });

  const blockDatesForCar = () => {
    if (!startDate || !endDate) {
      setError("Select both a start and an end date.");
      return;
    }
    run("block", async () => {
      const dates = await hostApi.blockDates(selectedCar.id, dayKey(startDate), dayKey(endDate));
      setBlockedDates(dates.map(parseDay));
      setStartDate(null);
      setEndDate(null);
    });
  };

  const unblockDate = (date) => {
    if (!window.confirm(`Unblock ${date.toDateString()}?`)) return;
    run("block", async () => {
      const dates = await hostApi.unblockDate(selectedCar.id, dayKey(date));
      setBlockedDates(dates.map(parseDay));
    });
  };

  /* ================= EARNINGS CHART ================= */
  const earningsChartData = {
    labels: monthlyEarnings.map((m) => m.month),
    datasets: [
      {
        label: "Monthly Earnings ($)",
        data: monthlyEarnings.map((m) => Number(m.total)),
        backgroundColor: palette.primary,
      },
    ],
  };

  const earningsChartOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: true, text: "Earnings Overview" },
    },
    scales: {
      x: { title: { display: true, text: "Month" } },
      y: { title: { display: true, text: "Earnings ($)" }, beginAtZero: true },
    },
  };

  if (loading)
    return (
      <div className="host-dashboard">
        <p>Loading dashboard...</p>
      </div>
    );

  return (
    <div className="host-dashboard">
      <h1>Host Dashboard</h1>
      <p className="welcome-text">
        Welcome back, <strong>{user.name}</strong>
      </p>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="summary-cards">
        <div className="summary-card">
          <h3>Total Cars</h3>
          <span>{cars.length}</span>
        </div>
        <div className="summary-card">
          <h3>Pending Requests</h3>
          <span>{stats?.pending_requests ?? 0}</span>
        </div>
        <div className="summary-card">
          <h3>Upcoming Trips</h3>
          <span>{stats?.upcoming_trips ?? 0}</span>
        </div>
        <div className="summary-card earnings">
          <h3>Lifetime Earnings</h3>
          <span>${Number(stats?.lifetime_earnings ?? 0).toFixed(2)}</span>
        </div>
      </div>

      {/* MONTHLY EARNINGS */}
      <section className="section">
        <h2>Monthly Earnings</h2>
        {monthlyEarnings.length === 0 ? (
          <p>No completed bookings yet.</p>
        ) : (
          <div className="chart-container">
            <Bar data={earningsChartData} options={earningsChartOptions} />
          </div>
        )}
      </section>

      {/* CAR LIST */}
      <section className="section">
        <div className="section-header">
          <h2>Your Cars</h2>
          <button
            className="btn primary"
            onClick={() => navigate("/host/add-car")}
          >
            + Add New Car
          </button>
        </div>

        <div className="cars-grid">
          {cars.map((car) => (
            <div className="car-card" key={car.id}>
              <h3>
                {car.brand} {car.model}
              </h3>
              <p>{car.city}</p>
              <p className="price">${car.price_per_day}/day</p>
              {car.review_count > 0 && (
                <p>
                  ★ {car.rating.toFixed(1)} ({car.review_count}) · {car.total_trips} trips
                </p>
              )}
              <span
                className={`status-badge ${
                  car.is_available ? "active" : "paused"
                }`}
              >
                {car.is_available ? "Available" : "Paused"}
              </span>
              <div className="card-actions">
                <button
                  className="btn secondary"
                  onClick={() => navigate(`/host/edit-car/${car.id}`)}
                >
                  Edit
                </button>
                <button
                  className="btn warning"
                  disabled={busy === `car-${car.id}`}
                  onClick={() => toggleAvailability(car.id, car.is_available)}
                >
                  {car.is_available ? "Pause" : "Unpause"}
                </button>
                <button
                  className="btn danger"
                  onClick={() => deleteCar(car.id)}
                >
                  Delete
                </button>
                <button
                  className="btn primary"
                  onClick={() => fetchBlockedDates(car.id)}
                >
                  Manage Availability
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* BLOCK / UNBLOCK DATES */}
        {selectedCar && showBlockPanel && (
          <div className="block-dates-section">
            <div className="block-panel-header">
              <h3>
                Manage Blocked Dates — {selectedCar.brand} {selectedCar.model}
              </h3>
              <button
                className="btn secondary"
                onClick={() => setShowBlockPanel(false)}
              >
                Close
              </button>
            </div>
            <p className="muted-text">{selectedCar.city}</p>

            <div className="date-picker-row">
              <DatePicker
                selected={startDate}
                onChange={setStartDate}
                selectsStart
                startDate={startDate}
                endDate={endDate}
                excludeDates={blockedDates}
                minDate={new Date()}
                placeholderText="Start Date"
              />
              <DatePicker
                selected={endDate}
                onChange={setEndDate}
                selectsEnd
                startDate={startDate}
                endDate={endDate}
                minDate={startDate}
                excludeDates={blockedDates}
                placeholderText="End Date"
              />
              <button className="btn primary" onClick={blockDatesForCar} disabled={busy === "block"}>
                Block Dates
              </button>
            </div>

            <div className="blocked-dates-card">
              <h4>Blocked Dates</h4>
              {blockedDates.length === 0 ? (
                <p className="empty-text">No blocked dates</p>
              ) : (
                <div className="date-chips">
                  {blockedDates.map((d, idx) => (
                    <button
                      key={idx}
                      disabled={busy === "block"}
                      className="date-chip"
                      onClick={() => unblockDate(d)}
                      type="button"
                    >
                      {d.toLocaleDateString()} ✕
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* BOOKINGS */}
      <section className="section">
        <h2>Booking Requests</h2>
        <div className="booking-list">
          {bookings.length === 0 && <p>No bookings yet.</p>}
          {bookings.map((b) => (
            <div className="booking-card" key={b.id}>
              <div>
                <strong>
                  {b.brand} {b.model}
                </strong>
                <p>
                  Renter: {b.renter_name} · {b.days} day{b.days === 1 ? "" : "s"}
                </p>
                <p>
                  {formatDate(b.start_date)} → {formatDate(b.end_date)}
                </p>
              </div>
              <div className="booking-right">
                <span className={`status ${b.status}`}>{b.status}</span>
                <p className="price">${b.total_price}</p>
                {b.payment_status && <small>Payment: {b.payment_status}</small>}
                {b.status === "pending" && (
                  <div className="booking-actions" aria-busy={busy === `booking-${b.id}`}>
                    <button
                      className="btn primary"
                      onClick={() => updateBookingStatus(b.id, "approve")}
                    >
                      Approve
                    </button>
                    <button
                      className="btn danger"
                      onClick={() => updateBookingStatus(b.id, "reject")}
                    >
                      Reject
                    </button>
                  </div>
                )}
                {b.status === "approved" && (
                  <button
                    className="btn success"
                    disabled={busy === `booking-${b.id}`}
                    onClick={() => updateBookingStatus(b.id, "complete")}
                  >
                    Mark Completed
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default HostDashboard;
