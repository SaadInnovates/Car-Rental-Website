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

import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "../styles/HostDashboard.css";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

const HostDashboard = () => {
  const { user, token, logout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [cars, setCars] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState(0);
  const [monthlyEarnings, setMonthlyEarnings] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedCar, setSelectedCar] = useState(null);
  const [blockedDates, setBlockedDates] = useState([]);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [showBlockPanel, setShowBlockPanel] = useState(false); // toggle block panel

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  /* ================= FETCH DASHBOARD ================= */
  useEffect(() => {
    if (!token) return;

    const fetchAll = async () => {
      try {
        const dashboardRes = await fetch(
          "http://localhost:5000/api/host/dashboard",
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const dashboardData = await dashboardRes.json();
        if (!dashboardRes.ok) throw new Error(dashboardData.message);

        setCars(dashboardData.cars || []);
        setBookings(dashboardData.bookings || []);
        setEarnings(dashboardData.earnings || 0);
        setMonthlyEarnings(dashboardData.monthlyEarnings || []);
      } catch (err) {
        console.error(err.message);
        alert("Session expired. Please login again.");
        logout();
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [token, logout, navigate]);

  /* ================= CAR ACTIONS ================= */
  const toggleAvailability = async (carId, currentStatus) => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/host/cars/${carId}/availability`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ is_available: !currentStatus }),
        }
      );
      const updatedCar = await res.json();
      if (!res.ok) throw new Error(updatedCar.message);
      setCars((prev) => prev.map((c) => (c.id === carId ? updatedCar : c)));
    } catch (err) {
      alert(err.message);
    }
  };

  const deleteCar = async (carId) => {
    if (!window.confirm("Delete this car permanently?")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/host/cars/${carId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Delete failed");
      setCars((prev) => prev.filter((c) => c.id !== carId));
    } catch (err) {
      alert(err.message);
    }
  };

  /* ================= BOOKING ACTIONS ================= */
  const updateBookingStatus = async (bookingId, action) => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/host/bookings/${bookingId}/${action}`,
        { method: "PATCH", headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.message);

      // Merge the updated status into existing booking
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId ? { ...b, status: updated.status } : b
        )
      );
    } catch (err) {
      alert(err.message);
    }
  };

  /* ================= BLOCK/UNBLOCK DATES ================= */
  const fetchBlockedDates = async (carId) => {
    try {
      const car = cars.find((c) => c.id === carId);
      setSelectedCar(car);

      const res = await fetch(
        `http://localhost:5000/api/host/cars/${carId}/blocked-dates`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setBlockedDates(data.map((d) => new Date(d)));
      setShowBlockPanel(true); // show panel automatically
    } catch (err) {
      alert(err.message);
    }
  };

  const blockDatesForCar = async () => {
    if (!startDate || !endDate) return alert("Select both start and end dates");
    try {
      const res = await fetch(
        `http://localhost:5000/api/host/cars/${selectedCar.id}/block-dates`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            start_date: startDate.toLocaleDateString("en-CA"),
            end_date: endDate.toLocaleDateString("en-CA"),
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      // Refresh blocked dates immediately
      const blockedRes = await fetch(
        `http://localhost:5000/api/host/cars/${selectedCar.id}/blocked-dates`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const blockedData = await blockedRes.json();
      if (!blockedRes.ok) throw new Error(blockedData.message);

      setBlockedDates(blockedData.map((d) => new Date(d)));
      setStartDate(null);
      setEndDate(null);
    } catch (err) {
      alert(err.message);
    }
  };

  const unblockDate = async (date) => {
    if (!window.confirm(`Unblock ${date.toDateString()}?`)) return;

    try {
      const formattedDate = date.toISOString().split("T")[0]; // always YYYY-MM-DD in UTC

      const res = await fetch(
        `http://localhost:5000/api/host/cars/${selectedCar.id}/unblock-date`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ date: formattedDate }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      // ✅ Update UI immediately with correct date comparison
      setBlockedDates((prev) =>
        prev.filter((d) => d.toISOString().split("T")[0] !== formattedDate)
      );
    } catch (err) {
      alert(err.message);
    }
  };

  /* ================= EARNINGS CHART ================= */
  const earningsChartData = {
    labels: monthlyEarnings.map((m) => m.month),
    datasets: [
      {
        label: "Monthly Earnings ($)",
        data: monthlyEarnings.map((m) => Number(m.total)),
        backgroundColor: "#007bff",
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

  if (!user || !["host", "admin"].includes(user.role)) {
    return (
      <div className="host-dashboard">
        <h2>Access Denied</h2>
      </div>
    );
  }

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

      {/* SUMMARY CARDS */}
      <div className="summary-cards">
        <div className="summary-card">
          <h3>Total Cars</h3>
          <span>{cars.length}</span>
        </div>
        <div className="summary-card">
          <h3>Total Bookings</h3>
          <span>{bookings.length}</span>
        </div>
        <div className="summary-card earnings">
          <h3>Lifetime Earnings</h3>
          <span>${earnings}</span>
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
              <button className="btn primary" onClick={blockDatesForCar}>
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
                <p>Renter: {b.renter_name}</p>
                <p>
                  {formatDate(b.start_date)} → {formatDate(b.end_date)}
                </p>
              </div>
              <div className="booking-right">
                <span className={`status ${b.status}`}>{b.status}</span>
                <p className="price">${b.total_price}</p>
                {b.status === "pending" && (
                  <div className="booking-actions">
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
