import React, { useState, useEffect } from "react";
import "../styles/CarGallery.css";

import { DEFAULT_CAR_IMAGE } from "../config";

const CarGallery = ({ images = [] }) => {
  const urls = images.map((img) => img.image_url).filter(Boolean);
  const normalizedImages = urls.length > 0 ? urls : [DEFAULT_CAR_IMAGE];

  const [activeIndex, setActiveIndex] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  const activeImage = normalizedImages[activeIndex];

  const next = () => setActiveIndex((i) => (i + 1) % normalizedImages.length);

  const prev = () =>
    setActiveIndex((i) => (i === 0 ? normalizedImages.length - 1 : i - 1));

  const count = normalizedImages.length;
  useEffect(() => {
    if (!fullscreen) return;

    const handleKey = (e) => {
      if (e.key === "Escape") setFullscreen(false);
      if (e.key === "ArrowRight") setActiveIndex((i) => (i + 1) % count);
      if (e.key === "ArrowLeft") setActiveIndex((i) => (i === 0 ? count - 1 : i - 1));
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [fullscreen, count]);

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
