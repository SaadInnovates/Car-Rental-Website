import React, { useState, useEffect } from "react";
import "../styles/CarGallery.css";

const API_HOST = "http://localhost:5000/";
const FALLBACK_IMAGE = "/images/default-car.jfif";

const CarGallery = ({ images = [] }) => {
  const normalizedImages =
    images.length > 0
      ? images.map((img) =>
          img.image_url?.startsWith("http")
            ? img.image_url
            : `${API_HOST}${img.image_url}`
        )
      : [FALLBACK_IMAGE];

  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const activeImage = normalizedImages[activeIndex];

  const next = () => setActiveIndex((i) => (i + 1) % normalizedImages.length);

  const prev = () =>
    setActiveIndex((i) => (i === 0 ? normalizedImages.length - 1 : i - 1));

  useEffect(() => {
    if (!fullscreen) return;

    const handleKey = (e) => {
      if (e.key === "Escape") setFullscreen(false);
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [fullscreen, normalizedImages.length]);

  return (
    <>
      <div className="car-gallery">
        <div className="main-image" onClick={() => setFullscreen(true)}>
          <img src={activeImage} alt="Car" />
        </div>

        {normalizedImages.length > 1 && (
          <div className="thumbnail-row">
            {normalizedImages.map((img, index) => (
              <img
                key={index}
                src={img}
                alt={`Thumbnail ${index}`}
                className={index === activeIndex ? "active" : ""}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
        )}
      </div>

      {fullscreen && (
        <div className="fullscreen-overlay">
          <div
            className="fullscreen-backdrop"
            onClick={() => setFullscreen(false)}
          />

          <div className="fullscreen-content">
            <button className="close-btn" onClick={() => setFullscreen(false)}>
              ✕
            </button>

            {normalizedImages.length > 1 && (
              <>
                <button className="nav-btn left" onClick={prev}>
                  ‹
                </button>
                <button className="nav-btn right" onClick={next}>
                  ›
                </button>
              </>
            )}

            <img src={activeImage} alt="Fullscreen car" />
          </div>
        </div>
      )}
    </>
  );
};

export default CarGallery;
