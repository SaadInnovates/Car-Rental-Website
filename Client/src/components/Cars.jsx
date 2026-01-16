import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import {
  FaSearch,
  FaStar,
  FaChevronLeft,
  FaChevronRight,
  FaCar,
  FaMapMarkerAlt,
  FaFilter,
  FaCalendarAlt,
  FaGasPump,
  FaUserFriends,
  FaCog,
} from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import "../styles/Cars.css";
import axios from "axios";

const API_BASE = "http://localhost:5000/api";

const INITIAL_FILTERS = {
  city: "",
  brand: [],
  car_type: "",
  minPrice: "",
  maxPrice: "",
  sort: "",
  startDate: "",
  endDate: "",
};

const carTypes = [
  "SUV",
  "Sedan",
  "Coupe",
  "Convertible",
  "Luxury",
  "Sports",
  "Electric",
  "Van",
  "Truck",
];

const popularBrands = [
  "Tesla",
  "BMW",
  "Mercedes",
  "Audi",
  "Toyota",
  "Honda",
  "Ford",
  "Porsche",
  "Chevrolet",
  "Nissan",
];

const Cars = () => {
  const navigate = useNavigate();
  const luxuryScrollRef = useRef(null);

  const [cars, setCars] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loading, setLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [wishlist, setWishlist] = useState(new Set());

  // Pagination
  const [page, setPage] = useState(1);
  const limit = 20; // adjust as needed

  // Price formatter memoized
  const priceFormatter = useMemo(
    () =>
      new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: 0,
      }),
    []
  );

  // ========== API Calls ==========
  const fetchCars = useCallback(
    async (params = {}) => {
      try {
        setLoading(true);
        const res = await axios.get(`${API_BASE}/cars`, {
          params: { limit, page, ...params },
        });
        setCars(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Error fetching cars:", err);
        setCars([]);
      } finally {
        setLoading(false);
      }
    },
    [page]
  );

  useEffect(() => {
    fetchCars(filters);
  }, [fetchCars, filters]);

  // ========== Handlers ==========
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }, []);

  const toggleBrand = useCallback((brand) => {
    setFilters((prev) => {
      const newBrands = prev.brand.includes(brand)
        ? prev.brand.filter((b) => b !== brand)
        : [...prev.brand, brand];
      return { ...prev, brand: newBrands };
    });
  }, []);

  const handleSearch = useCallback(() => {
    setPage(1); // reset to first page
    fetchCars(filters);
  }, [filters, fetchCars]);

  const handleReset = useCallback(() => {
    setFilters(INITIAL_FILTERS);
    setPage(1);
  }, []);

  const scroll = useCallback((ref, direction) => {
    if (!ref.current) return;
    const amount = direction === "left" ? -400 : 400;
    ref.current.scrollBy({ left: amount, behavior: "smooth" });
  }, []);

  const toggleWishlist = useCallback((carId) => {
    setWishlist((prev) => {
      const newSet = new Set(prev);
      newSet.has(carId) ? newSet.delete(carId) : newSet.add(carId);
      return newSet;
    });
  }, []);

  // ========== Image Helper ==========
  const getImageUrl = useCallback((car) => {
    const imagePath = car.image || car.images?.[0]?.image_url;
    if (!imagePath) return null;
    return `http://localhost:5000/${imagePath}`;
  }, []);

  const formatPrice = useCallback(
    (price) => priceFormatter.format(price || 0),
    [priceFormatter]
  );

  // ========== Render Car Card ==========
  const renderCarCard = useCallback(
    (car, showFeatures = false, index) => {
      const imageUrl = getImageUrl(car);
      const isInWishlist = wishlist.has(car.id);
      const rating = Number(car.rating) || 4.8;

      return (
        <div
          className="car-card clickable"
          key={`${car.id}-${index}`}
          onClick={() => navigate(`/cars/${car.id}`)}
        >
          <div className="car-card-header">
            <div className="car-tags">
              {car.car_type === "Luxury" && (
                <span
                  className="tag luxury"
                  style={{ backgroundColor: "#FFD700", color: "#000" }}
                >
                  Luxury
                </span>
              )}
              {car.is_delivery_available && (
                <span
                  className="tag delivery"
                  style={{ backgroundColor: "#4CAF50", color: "#fff" }}
                >
                  Delivery
                </span>
              )}
            </div>
          </div>

          <div className="car-image-container">
            {imageUrl ? (
              <img
                src={imageUrl}
                loading="lazy"
                alt={`${car.brand} ${car.model}`}
                className="car-image"
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src =
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='200' viewBox='0 0 300 200'%3E%3Crect width='300' height='200' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' font-family='Arial' font-size='14' text-anchor='middle' dy='.3em' fill='%23666'%3ENo Image%3C/text%3E%3C/svg%3E";
                  e.target.className = "car-image fallback";
                }}
              />
            ) : (
              <div className="no-image-placeholder">
                <FaCar className="no-image-icon" />
                <p>No image available</p>
              </div>
            )}
          </div>

          <div className="car-card-content">
            <div className="car-title">
              <h3>
                {car.brand} {car.model}
              </h3>
              <div className="car-rating">
                <FaStar className="star-icon" />
                <span
                  style={{
                    color: rating >= 4.5 ? "green" : "orange",
                    fontWeight: "bold",
                  }}
                >
                  {rating.toFixed(1)}
                </span>
                <span className="review-count">
                  ({car.review_count || 120})
                </span>
              </div>
            </div>

            <p className="car-location">
              <FaMapMarkerAlt /> {car.city || "Los Angeles, CA"}
            </p>

            {showFeatures && car.features && (
              <div className="car-features">
                <div className="feature">
                  <FaUserFriends />
                  <span>{car.seats || 5} seats</span>
                </div>
                <div className="feature">
                  <FaCog />
                  <span>{car.transmission || "Automatic"}</span>
                </div>
                <div className="feature">
                  <FaGasPump />
                  <span>{car.fuel_type || "Gasoline"}</span>
                </div>
              </div>
            )}

            <div className="car-price">
              <div className="price-per-day">
                <span className="price">
                  {formatPrice(car.price_per_day || 89)}
                </span>
                <span className="price-label">/ day</span>
              </div>
              <span className="total-price">
                Total: {formatPrice((car.price_per_day || 89) * 3)}
              </span>
            </div>
          </div>
        </div>
      );
    },
    [getImageUrl, wishlist, navigate, formatPrice]
  );

  // ========== Derived Lists ==========
  const luxuryCars = useMemo(
    () => cars.filter((c) => c.car_type === "Luxury"),
    [cars]
  );
  const otherCars = useMemo(
    () => cars.filter((c) => c.car_type !== "Luxury"),
    [cars]
  );

  // ========== Render ==========
  return (
    <div className="cars-container">
      {/* Hero Section */}
      <div className="cars-hero">
        <div className="hero-overlay">
          <div className="hero-content">
            <h1>Find the perfect car to rent</h1>
            <p>Choose from thousands of cars for any occasion</p>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-container">
        <div className="turo-search-bar">
          <div className="search-input-group">
            <FaMapMarkerAlt className="search-icon" />
            <input
              name="city"
              placeholder="Where are you from?"
              value={filters.city}
              onChange={handleChange}
              className="search-input"
            />
          </div>
          <div className="search-divider"></div>
          <div className="search-input-group">
            <FaCalendarAlt className="search-icon" />
            Start:
            <input
              type="date"
              name="startDate"
              value={filters.startDate}
              onChange={handleChange}
              className="search-input"
            />
          </div>
          <div className="search-divider"> </div>
          <div className="search-input-group">
            <FaCalendarAlt className="search-icon" />
            End:
            <input
              type="date"
              name="endDate"
              value={filters.endDate}
              onChange={handleChange}
              className="search-input"
            />
          </div>
          <button className="search-button" onClick={handleSearch}>
            <FaSearch className="search-button-icon" /> <span>Search</span>
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="filter-container">
        <div className="filter-header">
          <div
            className="filter-toggle"
            onClick={() => setShowFilters(!showFilters)}
          >
            <FaFilter /> {showFilters ? "Hide Filters" : "Show Filters"}
          </div>

          <div className="popular-filters">
            {popularBrands.slice(0, 5).map((brand) => (
              <button
                key={brand}
                className={`filter-chip ${
                  filters.brand.includes(brand) ? "active" : ""
                }`}
                onClick={() => toggleBrand(brand)}
              >
                {brand}
              </button>
            ))}
          </div>
        </div>

        {showFilters && (
          <div className="advanced-filters">
            <div className="filters-grid">
              <div className="filter-section">
                <h4>Car Type</h4>
                <div className="filter-chips">
                  {carTypes.map((type) => (
                    <button
                      key={type}
                      className={`filter-chip ${
                        filters.car_type === type ? "active" : ""
                      }`}
                      onClick={() =>
                        setFilters((prev) => ({ ...prev, car_type: type }))
                      }
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="filter-section">
                <h4>Price Range</h4>
                <div className="price-inputs">
                  <input
                    type="number"
                    name="minPrice"
                    placeholder="Min $"
                    value={filters.minPrice}
                    onChange={handleChange}
                    min="0"
                  />
                  <span className="price-dash">-</span>
                  <input
                    type="number"
                    name="maxPrice"
                    placeholder="Max $"
                    value={filters.maxPrice}
                    onChange={handleChange}
                    min="0"
                  />
                </div>
              </div>

              <div className="filter-section">
                <h4>Sort By</h4>
                <select
                  name="sort"
                  value={filters.sort}
                  onChange={handleChange}
                  className="sort-select"
                >
                  <option value="">Recommended</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating_desc">Highest Rated</option>
                  <option value="reviews_desc">Most Reviews</option>
                </select>
              </div>

              <div className="filter-actions">
                <button className="apply-filters" onClick={handleSearch}>
                  Apply Filters
                </button>
                <button className="reset-filters" onClick={handleReset}>
                  Reset All
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Luxury Cars */}
      {luxuryCars.length > 0 && (
        <div className="section luxury-section">
          <div className="section-header">
            <h2>Luxury & Premium</h2>
            <div className="section-controls">
              <button
                className="scroll-btn"
                onClick={() => scroll(luxuryScrollRef, "left")}
              >
                <FaChevronLeft />
              </button>
              <button
                className="scroll-btn"
                onClick={() => scroll(luxuryScrollRef, "right")}
              >
                <FaChevronRight />
              </button>
            </div>
          </div>
          <div className="cars-grid horizontal-scroll" ref={luxuryScrollRef}>
            {luxuryCars.map((car, index) => renderCarCard(car, true, index))}
          </div>
        </div>
      )}

      {/* All Cars */}
      <div className="section all-cars-section">
        <div className="section-header">
          <h2>All Available Cars ({otherCars.length})</h2>
          <div className="results-info">
            {filters.city && (
              <span className="location-tag">{filters.city}</span>
            )}
            {filters.car_type && (
              <span className="type-tag">{filters.car_type}</span>
            )}
            {filters.brand.length > 0 &&
              filters.brand.map((b) => (
                <span key={b} className="brand-tag">
                  {b}
                </span>
              ))}
          </div>
        </div>

        {loading ? (
          <div className="loading-container">
            <div className="loading-spinner"></div>
            <p>Finding the perfect cars for you...</p>
          </div>
        ) : (
          <div className="cars-grid all-cars-grid">
            {otherCars.length > 0 ? (
              otherCars.map((car, index) => renderCarCard(car, true, index))
            ) : (
              <div className="no-results">
                <FaCar className="no-results-icon" />
                <h3>No cars found</h3>
                <p>
                  Try adjusting your filters or search in a different location
                </p>
                <button className="reset-search-btn" onClick={handleReset}>
                  Reset All Filters
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Cars;
