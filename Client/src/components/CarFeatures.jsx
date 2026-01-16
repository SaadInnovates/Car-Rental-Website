import React from "react";
import "../styles/CarFeatures.css";

const CarFeatures = ({ features = {} }) => {
  const categories = {
    Safety: [
      { key: "airbags", label: "Airbags", icon: "bi-shield-check" },
      { key: "abs", label: "ABS", icon: "bi-sliders" },
      { key: "backup_camera", label: "Backup camera", icon: "bi-camera-video" },
      {
        key: "blind_spot_monitor",
        label: "Blind spot monitor",
        icon: "bi-eye",
      },
      { key: "traction_control", label: "Traction control", icon: "bi-snow" },
    ],
    Comfort: [
      { key: "ac", label: "Air conditioning", icon: "bi-thermometer-snow" },
      { key: "premium_audio", label: "Premium audio", icon: "bi-music-note" },
      { key: "bluetooth", label: "Bluetooth", icon: "bi-bluetooth" },
      { key: "usb_ports", label: "USB ports", icon: "bi-usb-plug" },
      { key: "sunroof", label: "Sunroof", icon: "bi-brightness-high" },
    ],
    Convenience: [
      { key: "keyless_entry", label: "Keyless entry", icon: "bi-key" },
      { key: "push_start", label: "Push start", icon: "bi-play-circle" },
      { key: "parking_sensors", label: "Parking sensors", icon: "bi-camera" },
      {
        key: "cruise_control",
        label: "Cruise control",
        icon: "bi-speedometer",
      },
      {
        key: "auto_headlights",
        label: "Auto headlights",
        icon: "bi-lightbulb",
      },
    ],
  };

  // Main features like seats, transmission, fuel
  const mainFeatures = [
    { key: "seats", label: "Seats", icon: "bi-people-fill" },
    { key: "transmission", label: "Transmission", icon: "bi-gear-fill" },
    { key: "fuel_type", label: "Fuel Type", icon: "bi-droplet-half" },
  ];

  return (
    <div className="car-features">
      <h3 className="features-title">Features & Amenities</h3>

      {/* Main features */}
      <div className="feature-category">
        <h4>General</h4>
        <div className="features-grid">
          {mainFeatures.map((item) => (
            <div key={item.key} className="feature-card active">
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
              <span className="status">{features[item.key]}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Nested features */}
      {Object.entries(categories).map(([category, items]) => (
        <div key={category} className="feature-category">
          <h4>{category}</h4>
          <div className="features-grid">
            {items.map((item) => {
              const categoryKey = category.toLowerCase(); // safety, comfort, convenience
              const active =
                features[categoryKey] &&
                features[categoryKey][item.key] === true;

              return (
                <div
                  key={item.key}
                  className={`feature-card ${active ? "active" : "inactive"}`}
                >
                  <i className={`bi ${item.icon}`} />
                  <span>{item.label}</span>
                  <span className="status">{active ? "✓" : "—"}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <div className="extra-info">
        <h4>Additional information</h4>
        <ul>
          <li>Fuel: Return with same level</li>
          <li>Mileage: 200 miles/day included</li>
          <li>Extra mileage: $0.35 / mile</li>
          <li>Tolls: Guest responsibility</li>
        </ul>
      </div>
    </div>
  );
};

export default CarFeatures;
