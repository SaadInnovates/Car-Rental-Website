import { useEffect, useState } from "react";
import { MAX_PHOTO_MB } from "../config";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import CarForm from "./CarForm";
import { hostApi } from "../api";
import { EMPTY_CAR, FEATURE_CATEGORIES, carToForm, formToCar } from "../utils/car";
import "../styles/EditCar.css";
import "../styles/AddEditCar.css";

const EditCar = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isFromAdmin = location.state?.from === "admin" || location.pathname.startsWith("/admin");

  const [data, setData] = useState(EMPTY_CAR);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [notice, setNotice] = useState(
    location.state?.created ? { type: "success", text: "Car created. Now add some photos." } : null
  );

  const goBack = () =>
    navigate(isFromAdmin ? "/admin/dashboard" : "/host/dashboard", isFromAdmin ? { state: { activeTab: "cars" } } : undefined);

  useEffect(() => {
    hostApi
      .getCar(id)
      .then((car) => {
        setData(carToForm(car));
        setImages(car.images ?? []);
      })
      .catch((err) => setNotice({ type: "error", text: err.message }));
  }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setNotice(null);
    try {
      await hostApi.updateCar(id, formToCar(data));
      goBack();
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      setLoading(false);
    }
  };

  const uploadImage = async (file) => {
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) {
      setNotice({ type: "error", text: `Photos must be ${MAX_PHOTO_MB} MB or smaller.` });
      return;
    }
    setImageUploading(true);
    setNotice(null);
    try {
      const img = await hostApi.addImage(id, file);
      setImages((prev) => [...prev, img]);
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setImageUploading(false);
    }
  };

  const deleteImage = async (imageId) => {
    if (!window.confirm("Delete this photo?")) return;
    try {
      await hostApi.deleteImage(id, imageId);
      setImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err) {
      setNotice({ type: "error", text: err.message });
    }
  };

  return (
    <div className="edit-car-page">
      <div className="page-header">
        <button className="back-button" onClick={goBack}>
          ← Back to {isFromAdmin ? "Admin Dashboard" : "Host Dashboard"}
        </button>
        <h1>Edit Car</h1>
        {isFromAdmin && <span className="admin-badge">Admin Mode</span>}
      </div>

      {notice && <div className={`alert ${notice.type === "error" ? "alert-danger" : "alert-success"}`}>{notice.text}</div>}

      <CarForm
        data={data}
        setData={setData}
        images={images}
        uploadImage={uploadImage}
        deleteImage={deleteImage}
        onSubmit={submit}
        loading={loading}
        imageUploading={imageUploading}
        categories={FEATURE_CATEGORIES}
      />
    </div>
  );
};

export default EditCar;
