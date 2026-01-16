import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSearch,
  FaCompass,
  FaTruck,
  FaChevronLeft,
  FaChevronRight,
} from "react-icons/fa";
import "../styles/Carousel.css";

const slides = [
  {
    title: "Elegance Meets the Open Road",
    description:
      "Turn heads while enjoying comfort and style every mile of the way",
    buttonText: "Find your car",
    icon: <FaSearch />,
    image:
      "https://images.unsplash.com/photo-1590362891991-f776e747a588?w=1400&h=700&fit=crop",
  },
  {
    title: "Adventure Has a New Name",
    description:
      "Conquer mountains, deserts, and city streets with unstoppable power",
    buttonText: "Start exploring",
    icon: <FaCompass />,
    image:
      "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=1400&h=700&fit=crop",
  },
  {
    title: "Strength You Can Trust",
    description: "Built tough for every challenge, ready for your next journey",
    buttonText: "Explore HVs",
    icon: <FaTruck />,
    image:
      "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=1400&h=700&fit=crop",
  },
];

const Carousel = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const navigate = useNavigate();

  // Auto slide
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handleButtonClick = () => {
    navigate("/cars");
  };

  return (
    <div className="modern-carousel">
      {/* Slides */}
      <div
        className="carousel-track"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {slides.map((slide, index) => (
          <div className="carousel-slide" key={index}>
            <img src={slide.image} alt={slide.title} />
            <div className="carousel-caption">
              <h1>{slide.title}</h1>
              <p>{slide.description}</p>
              <button className="carousel-btn" onClick={handleButtonClick}>
                {slide.icon}
                <span>{slide.buttonText}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Controls */}
      <button className="carousel-control prev" onClick={prevSlide}>
        <FaChevronLeft />
      </button>
      <button className="carousel-control next" onClick={nextSlide}>
        <FaChevronRight />
      </button>

      {/* Indicators */}
      <div className="carousel-indicators">
        {slides.map((_, index) => (
          <button
            key={index}
            className={index === currentIndex ? "active" : ""}
            onClick={() => setCurrentIndex(index)}
          />
        ))}
      </div>
    </div>
  );
};

export default Carousel;
