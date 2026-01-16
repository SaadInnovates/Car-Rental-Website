import { useState, useContext } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import CarForm from "../components/CarForm";
import "../styles/AddCar.css";
import "../styles/AddEditCar.css";

// Feature categories
const categories = {
  Safety: [
    { key: "airbags", label: "Airbags", icon: "bi-shield-check" },
    { key: "abs", label: "ABS", icon: "bi-sliders" },
    { key: "backup_camera", label: "Backup camera", icon: "bi-camera-video" },
    { key: "blind_spot_monitor", label: "Blind spot monitor", icon: "bi-eye" },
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
    { key: "cruise_control", label: "Cruise control", icon: "bi-speedometer" },
    { key: "auto_headlights", label: "Auto headlights", icon: "bi-lightbulb" },
  ],
};

const AddCar = () => {
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  // Check if coming from admin dashboard
  const isFromAdmin = location.state?.from === "admin";

  const [data, setData] = useState({
    brand: "",
    model: "",
    year: "",
    car_type: "",
    city: "",
    price_per_day: "",
    description: "",
    seats: "",
    transmission: "",
    fuel_type: "",
    features_json: {
      Safety: {},
      Comfort: {},
      Convenience: {},
    },
  });

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/host/cars", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to create car");
      }

      const car = await res.json();

      // Redirect to Edit page for image upload
      // Pass the admin flag to EditCar

      const editRoute = isFromAdmin
        ? `/admin/edit-car/${car.id}`
        : `/host/edit-car/${car.id}`;

      navigate(editRoute, {
        state: { from: isFromAdmin ? "admin" : "host" },
      });
    } catch (err) {
      alert(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="add-car-page">
      <div className="page-header">
        <button
          className="back-button"
          onClick={() =>
            isFromAdmin
              ? navigate("/admin/dashboard")
              : navigate("/host/dashboard")
          }
        >
          ← Back to {isFromAdmin ? "Admin Dashboard" : "Host Dashboard"}
        </button>
        <h1>Add Car</h1>
        {isFromAdmin && <span className="admin-badge">Admin Mode</span>}
      </div>

      <p className="hint">
        Add car details first. You can upload images after creating the car.
      </p>

      <CarForm
        data={data}
        setData={setData}
        images={images}
        setImages={setImages}
        onSubmit={submit}
        loading={loading}
        categories={categories}
        isFromAdmin={isFromAdmin}
      />
    </div>
  );
};

export default AddCar;
