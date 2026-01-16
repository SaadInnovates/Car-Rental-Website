import React, { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

import Bookings from "./Bookings";
import CarGallery from "./CarGallery";
import HostProfile from "./HostProfile";
import ReviewsSection from "./ReviewsSection";
import CarFeatures from "./CarFeatures";
import SupportTicket from "./SupportTicket";

import "../styles/CarDetails.css";

const API_BASE = "http://localhost:5000/api";

const tabs = ["overview", "features", "reviews", "host"];

const CarDetails = () => {
  const { id } = useParams();
  const [car, setCar] = useState(null);
  const [host, setHost] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [unavailableDates, setUnavailableDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [showSupportModal, setShowSupportModal] = useState(false);

  useEffect(() => {
    fetchCarDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchCarDetails = async () => {
    try {
      setLoading(true);

      const [carRes, reviewsRes, bookingsRes] = await Promise.all([
        axios.get(`${API_BASE}/cars/${id}`),
        axios.get(`${API_BASE}/reviews/car/${id}`),
        axios.get(`${API_BASE}/bookings/car/${id}/unavailable-dates`),
      ]);

      const carData = carRes.data;
      setCar(carData);

      setHost({
        host_name: carData.host_name || carData.name || "",
        avatar: carData.host_profile_image
          ? `http://localhost:5000/${carData.host_profile_image}`
          : "http://localhost:5000/images/default-avator.png",
        host_location: carData.city || "",
        response_time: carData.response_time || "<1h",
        host_bio: carData.host_bio || carData.bio || "",
        email_verified: carData.email_verified ?? true,
        identity_verified: carData.identity_verified ?? true,
        host_email: carData.host_email || "",
        host_phone: carData.host_phone || "",
      });

      setReviews(reviewsRes.data || []);
      setUnavailableDates(bookingsRes.data || []);
    } catch (err) {
      console.error("Failed to load car details:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner" />
        <p>Loading car details...</p>
      </div>
    );
  }

  if (!car) {
    return (
      <div className="not-found">
        <h2>Car not found</h2>
        <p>This listing may have been removed or is unavailable.</p>
      </div>
    );
  }

  const avgRating =
    reviews.length > 0
      ? (
          reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
        ).toFixed(1)
      : "New";

  return (
    <div className="car-detail-container">
      {/* ===== CAR HEADER ===== */}
      <header className="car-header">
        <h1 className="car-title">
          {car.brand} {car.model} {car.year}
        </h1>
        <div className="car-subtitle">
          <span className="car-type">{car.car_type}</span>
          <span className="car-location">📍 {car.city}</span>
          <span className="car-rating">
            ★ {avgRating} ({reviews.length})
          </span>
        </div>
      </header>

      {/* ===== MAIN CONTENT ===== */}
      <div className="car-detail-main">
        {/* LEFT COLUMN */}
        <div className="car-info-column">
          <CarGallery images={car.images} />

          {/* Tabs */}
          <nav className="detail-tabs">
            {tabs.map((tab) => (
              <button
                key={tab}
                className={`tab-btn ${activeTab === tab ? "active" : ""}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </nav>

          <div className="tab-content">
            {activeTab === "overview" && (
              <p className="car-description">{car.description}</p>
            )}
            {activeTab === "features" && (
              <CarFeatures features={car.features} />
            )}
            {activeTab === "reviews" && (
              <ReviewsSection
                carId={car.id}
                reviews={reviews}
                onReviewAdded={fetchCarDetails}
              />
            )}
            {activeTab === "host" && <HostProfile host={host} />}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <aside className="booking-column">
          <Bookings
            car={car}
            pricePerDay={car.price_per_day}
            unavailableDates={unavailableDates}
          />

          <button
            className="support-button"
            onClick={() => setShowSupportModal(true)}
          >
            Need help? Contact support
          </button>
        </aside>
      </div>

      {showSupportModal && (
        <SupportTicket
          carId={car.id}
          onClose={() => setShowSupportModal(false)}
        />
      )}
    </div>
  );
};

export default CarDetails;
