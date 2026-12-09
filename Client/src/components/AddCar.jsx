import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import CarForm from "./CarForm";
import { hostApi } from "../api";
import { EMPTY_CAR, FEATURE_CATEGORIES, formToCar } from "../utils/car";
import "../styles/AddCar.css";
import "../styles/AddEditCar.css";

const AddCar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isFromAdmin = location.state?.from === "admin" || location.pathname.startsWith("/admin");

  const [data, setData] = useState(EMPTY_CAR);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const car = await hostApi.createCar(formToCar(data));
      // Images are added on the edit page, once the car exists.
      navigate(isFromAdmin ? `/admin/edit-car/${car.id}` : `/host/edit-car/${car.id}`, {
        state: { from: isFromAdmin ? "admin" : "host", created: true },
      });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="add-car-page">
      <div className="page-header">
        <button className="back-button" onClick={() => navigate(isFromAdmin ? "/admin/dashboard" : "/host/dashboard")}>
          ← Back to {isFromAdmin ? "Admin Dashboard" : "Host Dashboard"}
        </button>
        <h1>Add Car</h1>
        {isFromAdmin && <span className="admin-badge">Admin Mode</span>}
      </div>

      <p className="hint">Add the car's details first. You can upload photos right after.</p>
      {error && <div className="alert alert-danger">{error}</div>}

      <CarForm data={data} setData={setData} onSubmit={submit} loading={loading} categories={FEATURE_CATEGORIES} />
    </div>
  );
};

export default AddCar;
