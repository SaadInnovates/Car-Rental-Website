import { useEffect, useState, useContext } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import CarForm from "../components/CarForm";
import "../styles/EditCar.css";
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

const EditCar = () => {
  const { id } = useParams();
  const { token } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  // Check if coming from admin
  const fromState = location.state?.from;
  const isFromAdmin =
    fromState === "admin" || location.pathname.startsWith("/admin");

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

  const goBack = () => {
    if (isFromAdmin) {
      navigate("/admin/dashboard", { state: { activeTab: "cars" } });
    } else {
      navigate("/host/dashboard");
    }
  };

  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:5000/api/host/cars/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => res.json())
      .then((car) => {
        setData({
          brand: car.brand,
          model: car.model,
          year: car.year,
          car_type: car.car_type,
          city: car.city,
          price_per_day: car.price_per_day,
          description: car.description,
          seats: car.seats,
          transmission: car.transmission,
          fuel_type: car.fuel_type,
          features_json: {
            Safety: car.features_json?.Safety || {},
            Comfort: car.features_json?.Comfort || {},
            Convenience: car.features_json?.Convenience || {},
          },
        });
        setImages(car.images || []);
      });
  }, [id, token]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch(`http://localhost:5000/api/host/cars/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update car");
      }

      // Redirect based on where user came from
      goBack();
    } catch (err) {
      alert(err.message);
      setLoading(false);
    }
  };

  const uploadImage = async (file) => {
    setImageUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);

      const res = await fetch(
        `http://localhost:5000/api/host/cars/${id}/image`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        }
      );

      if (!res.ok) {
        throw new Error("Failed to upload image");
      }

      const img = await res.json();
      setImages((prev) => [...prev, img]);
    } catch (err) {
      alert("Failed to upload image: " + err.message);
    } finally {
      setImageUploading(false);
    }
  };

  const deleteImage = async (imageId) => {
    try {
      const res = await fetch(
        `http://localhost:5000/api/host/cars/${id}/image/${imageId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) {
        throw new Error("Failed to delete image");
      }

      setImages(images.filter((img) => img.id !== imageId));
    } catch (err) {
      alert("Failed to delete image: " + err.message);
    }
  };

  return (
    <div className="edit-car-page">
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
        <h1>Edit Car</h1>
        {isFromAdmin && <span className="admin-badge">Admin Mode</span>}

        <div className="actions">
          <button className="btn-finish" onClick={goBack}>
            {isFromAdmin ? "Back to Admin Dashboard" : "Back to Host Dashboard"}
          </button>
        </div>
      </div>

      <CarForm
        data={data}
        setData={setData}
        images={images}
        setImages={setImages}
        uploadImage={uploadImage}
        deleteImage={deleteImage}
        onSubmit={submit}
        loading={loading}
        imageUploading={imageUploading}
        categories={categories}
        isFromAdmin={isFromAdmin}
      />
    </div>
  );
};

export default EditCar;
