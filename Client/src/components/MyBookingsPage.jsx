import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import BookingInvoice from "./BookingInvoice";
import axios from "axios";
import "../styles/MyBookingsPage.css";

const API_BASE = "http://localhost:5000/api";

const DEFAULT_CAR_IMAGE = "http://localhost:5000/images/default-car.jfif";

const MyBookingsPage = () => {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("upcoming");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showInvoice, setShowInvoice] = useState(false);

  const getImageUrl = (car) => {
    if (!car) return DEFAULT_CAR_IMAGE;

    let imagePath = null;

    if (car.image) imagePath = car.image;
    else if (car.image_url) imagePath = car.image_url;
    else if (Array.isArray(car.images) && car.images.length > 0) {
      imagePath = car.images[0]?.image_url || car.images[0];
    }

    if (!imagePath) return DEFAULT_CAR_IMAGE;

    const cleanPath = imagePath.startsWith("/")
      ? imagePath.slice(1)
      : imagePath;

    const finalPath = cleanPath.startsWith("public/")
      ? cleanPath.replace("public/", "")
      : cleanPath;

    return `http://localhost:5000/${finalPath}`;
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    const fetchBookings = async () => {
      try {
        const res = await axios.get(`${API_BASE}/bookings/mybookings`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const mappedBookings = (res.data || []).map((b) => ({
          ...b,
          car: {
            id: b.car_id,
            brand: b.brand,
            model: b.model,
            year: b.year,
            type: b.car_type,
            city: b.city,
            price_per_day: b.price_per_day,
            images: b.image_url ? [{ image_url: b.image_url }] : [],
          },
          user: {
            id: b.user_id,
            name: b.user_name,
            email: b.user_email,
          },
        }));

        const uniqueBookings = Array.from(
          new Map(mappedBookings.map((b) => [b.id, b])).values()
        );

        setBookings(uniqueBookings);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login", { replace: true });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
  }, [navigate]);

  const filteredBookings = bookings.filter((b) => {
    const now = new Date();
    const start = new Date(b.start_date);
    if (activeFilter === "upcoming") return start > now;
    if (activeFilter === "past") return start < now;
    if (activeFilter === "cancelled") return b.status === "rejected";
    return true;
  });

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner" />
        <p>Loading your trips…</p>
      </div>
    );
  }

  return (
    <div className="my-bookings-page fade-in">
      <header className="page-header">
        <h1>Your trips</h1>
        <div className="filters">
          {["upcoming", "past", "cancelled", "all"].map((f) => (
            <button
              key={f}
              className={`filter-pill ${activeFilter === f ? "active" : ""}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </header>

      {filteredBookings.length === 0 ? (
        <div className="empty-state">
          <h3>No {activeFilter} trips</h3>
          <Link to="/cars" className="primary-btn">
            Browse cars
          </Link>
        </div>
      ) : (
        <div className="bookings-grid">
          {filteredBookings.map((b) => (
            <div key={b.id} className="booking-card slide-up">
              <div className="image-wrapper">
                <img
                  src={getImageUrl(b.car)}
                  alt={`${b.car?.brand || "Car"} ${b.car?.model || ""}`}
                  className="car-image"
                  onError={(e) => {
                    e.target.src = DEFAULT_CAR_IMAGE;
                  }}
                />
              </div>

              <div className="card-body">
                <span className={`status-pill ${b.status}`}>{b.status}</span>

                <h3>
                  {b.car?.brand} {b.car?.model}
                </h3>

                <p className="host">Hosted in {b.car?.city}</p>

                <div className="dates">
                  {new Date(b.start_date).toLocaleDateString()} →{" "}
                  {new Date(b.end_date).toLocaleDateString()}
                </div>

                <div className="price">
                  ${Number(b.total_price || 0).toFixed(2)}
                </div>

                <div className="actions">
                  <button
                    className="secondary-btn"
                    onClick={() => {
                      setSelectedBooking(b);
                      setShowInvoice(true);
                    }}
                  >
                    Invoice
                  </button>

                  <Link to={`/cars/${b.car.id}`} className="link-btn">
                    View car
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showInvoice && selectedBooking && (
        <div className="invoice-overlay">
          <div className="invoice-modal">
            <div className="invoice-header">
              <h3>Booking Invoice</h3>
              <button
                className="close-btn"
                onClick={() => {
                  setShowInvoice(false);
                  setSelectedBooking(null);
                }}
                aria-label="Close invoice"
              >
                ✕
              </button>
            </div>

            <BookingInvoice booking={selectedBooking} />
          </div>
        </div>
      )}
    </div>
  );
};

export default MyBookingsPage;
