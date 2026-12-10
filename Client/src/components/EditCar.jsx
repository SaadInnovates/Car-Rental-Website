import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { hostApi } from "../api";
import { MAX_PHOTO_MB } from "../config";
import { EMPTY_CAR, carToForm, formToCar } from "../utils/car";
import CarForm from "./CarForm";

const EditCar = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  const backTo = isAdmin ? "/admin/dashboard?tab=cars" : "/host/dashboard";

  const [data, setData] = useState(EMPTY_CAR);
  const [images, setImages] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState(
    location.state?.created ? { type: "success", text: "Car saved. Add a few photos so renters can see it." } : null
  );

  useEffect(() => {
    hostApi
      .getCar(id)
      .then((car) => {
        setData(carToForm(car));
        setImages(car.images ?? []);
        setLoaded(true);
      })
      .catch((err) => setNotice({ type: "error", text: err.message }));
  }, [id]);

  const fail = (err) => {
    setNotice({ type: "error", text: err.message });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await hostApi.updateCar(id, formToCar(data));
      navigate(backTo);
    } catch (err) {
      fail(err);
      setSaving(false);
    }
  };

  /** Uploads one at a time so each photo keeps its order and a bad file doesn't sink the rest. */
  const upload = async (files) => {
    setUploading(true);
    setNotice(null);
    const tooBig = files.filter((f) => f.size > MAX_PHOTO_MB * 1024 * 1024);
    for (const file of files.filter((f) => !tooBig.includes(f))) {
      try {
        const img = await hostApi.addImage(id, file);
        setImages((prev) => [...prev, img]);
      } catch (err) {
        fail(err);
        break;
      }
    }
    if (tooBig.length) setNotice({ type: "error", text: `Skipped ${tooBig.map((f) => f.name).join(", ")}: photos must be ${MAX_PHOTO_MB} MB or smaller.` });
    setUploading(false);
  };

  const remove = async (imageId) => {
    try {
      await hostApi.deleteImage(id, imageId);
      setImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err) {
      fail(err);
    }
  };

  const name = [data.brand, data.model].filter(Boolean).join(" ");

  return (
    <CarForm
      title={name ? `Edit ${name}` : "Edit car"}
      data={data}
      setData={setData}
      onSubmit={submit}
      saving={saving}
      submitLabel="Save changes"
      notice={notice}
      backTo={backTo}
      backLabel={isAdmin ? "Admin" : "Hosting"}
      adminMode={isAdmin}
      loaded={loaded}
      photos={{ images, onUpload: upload, onDelete: remove, uploading }}
    />
  );
};

export default EditCar;
