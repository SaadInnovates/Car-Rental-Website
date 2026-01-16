import React, {
  useEffect,
  useState,
  useRef,
  useCallback,
  useMemo,
} from "react";
import axios from "axios";
import { FaStar, FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "../styles/CarCardsSection.css";

const API_BASE = "http://localhost:5000/api";

const CarCardsSection = () => {
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);
  const navigate = useNavigate();

  // ========== Fetch Cars ==========
  const fetchCars = useCallback(async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE}/cars`);
      setCars(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching cars:", err);
      setCars([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  // ========== Scroll ==========
  const scroll = useCallback((direction) => {
    if (!scrollRef.current) return;
    const scrollAmount = 300;
    scrollRef.current.scrollBy({
      left: direction === "left" ? -scrollAmount : scrollAmount,
      behavior: "smooth",
    });
  }, []);

  // ========== Helpers ==========
  const getImageUrl = useCallback((car) => {
    const imagePath = car.image || car.images?.[0]?.image_url;
    if (!imagePath) return "http://localhost:5000/images/default-car.jfif";
    return `http://localhost:5000/${imagePath}`;
  }, []);

  const formatPrice = useMemo(
    () =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format,
    []
  );

  const handleCardClick = useCallback(
    (id) => {
      navigate(`/cars/${id}`);
    },
    [navigate]
  );

  // ========== Render Car Card ==========
  const renderCarCard = useCallback(
    (car) => (
      <div
        className="car-card horizontal"
        key={car.id}
        onClick={() => handleCardClick(car.id)}
      >
        <div className="car-image">
          <img
            src={getImageUrl(car)}
            alt={`${car.brand} ${car.model}`}
            loading="lazy"
            onError={(e) => {
              e.target.onerror = null;
              e.target.src = "http://localhost:5000/images/default-car.jfif";
            }}
          />
        </div>
        <div className="car-details">
          <h3 className="car-name">
            {car.brand} {car.model}
          </h3>

          {car.rating ? (
            <div className="rating-section">
              <span className="rating">
                {Number(car.rating).toFixed(1)}
                <FaStar className="ms-1" />
              </span>
              <span className="trips">({car.review_count || 0} trips)</span>
            </div>
          ) : (
            <div className="rating-section">
              <span className="new-listing">New listing</span>
            </div>
          )}

          <div className="pricing">
            <span className="price">
              {formatPrice(car.price_per_day || 0)}/day
            </span>
          </div>
        </div>
      </div>
    ),
    [formatPrice, getImageUrl, handleCardClick]
  );

  return (
    <section className="car-cards-section">
      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="section-title">
            Monthly newer car rentals in Pakistan
          </h2>
          <div className="navigation-arrows">
            <button className="arrow-btn" onClick={() => scroll("left")}>
              <FaChevronLeft />
            </button>
            <button className="arrow-btn" onClick={() => scroll("right")}>
              <FaChevronRight />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Loading cars...</p>
          </div>
        ) : cars.length === 0 ? (
          <div className="no-results">
            <p>No cars found</p>
          </div>
        ) : (
          <div className="horizontal-scroll-container" ref={scrollRef}>
            {cars.map((car) => renderCarCard(car))}
          </div>
        )}
      </div>
    </section>
  );
};

export default CarCardsSection;
