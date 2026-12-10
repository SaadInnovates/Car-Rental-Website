import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hostApi } from "../api";
import { EMPTY_CAR, formToCar } from "../utils/car";
import CarForm from "./CarForm";

const AddCar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");

  const [data, setData] = useState(EMPTY_CAR);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const car = await hostApi.createCar(formToCar(data));
      // Photos are added on the edit page, once the car exists.
      navigate(isAdmin ? `/admin/edit-car/${car.id}` : `/host/edit-car/${car.id}`, { state: { created: true }, replace: true });
    } catch (err) {
      setNotice({ type: "error", text: err.message });
      setSaving(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <CarForm
      title="List a car"
      data={data}
      setData={setData}
      onSubmit={submit}
      saving={saving}
      submitLabel="Save and add photos"
      notice={notice}
      backTo={isAdmin ? "/admin/dashboard?tab=cars" : "/host/dashboard"}
      backLabel={isAdmin ? "Admin" : "Hosting"}
      adminMode={isAdmin}
      photos={null}
    />
  );
};

export default AddCar;
