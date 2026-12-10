import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { carsApi } from "../api";

import Bookings from "./Bookings";
import CarGallery from "./CarGallery";
import HostProfile from "./HostProfile";
import ReviewsSection from "./ReviewsSection";
import CarFeatures from "./CarFeatures";
import SupportTicket from "./SupportTicket";

import "../styles/CarDetails.css";

const tabs = ["overview", "features", "reviews", "host"];

const CarDetails = () => {
  const { id } = useParams();
  const [car, setCar] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [showSupportModal, setShowSupportModal] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [carData, reviewPage, avail] = await Promise.all([
        carsApi.get(id),
        carsApi.reviews(id, { limit: 50 }),
        carsApi.availability(id),
      ]);
      setCar(carData);
      setReviews(reviewPage.data);
      setAvailability(avail);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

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
        <h2>{error?.status === 404 || !error ? "Car not found" : "Couldn't load this car"}</h2>
        <p>{error?.status === 404 || !error ? "This listing may have been removed." : error.message}</p>
      </div>
    );
  }

  return (
    <div className="car-detail-container">
      <header className="car-header">
        <h1 className="car-title">
          {car.brand} {car.model} {car.year}
        </h1>
        <div className="car-subtitle">
          <span className="car-type">{car.car_type}</span>
          <span className="car-location">📍 {car.city}</span>
          <span className="car-rating">
            <span className="tw:text-primary" aria-hidden="true">★</span>{" "}
            {car.review_count > 0 ? car.rating.toFixed(1) : "New"} ({car.review_count})
          </span>
          {car.total_trips > 0 && <span className="car-trips">{car.total_trips} trips</span>}
        </div>
      </header>

      <div className="car-detail-main">
        <div className="car-info-column">
          <CarGallery images={car.images} />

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
              <p className="car-description">{car.description || "The host hasn't added a description yet."}</p>
            )}
            {activeTab === "features" && <CarFeatures features={car.features} />}
            {activeTab === "reviews" && (
              <ReviewsSection carId={car.id} hostId={car.host_id} reviews={reviews} onChanged={load} />
            )}
            {activeTab === "host" && <HostProfile host={car.host} city={car.city} />}
          </div>
        </div>

        <aside className="booking-column">
          <Bookings car={car} availability={availability} />

          <button className="support-button" onClick={() => setShowSupportModal(true)}>
            Need help? Contact support
          </button>
        </aside>
      </div>

      {showSupportModal && <SupportTicket carId={car.id} onClose={() => setShowSupportModal(false)} />}
    </div>
  );
};

export default CarDetails;
