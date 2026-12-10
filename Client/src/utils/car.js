// Shared by AddCar and EditCar.

export const FEATURE_CATEGORIES = {
  Safety: [
    { key: "airbags", label: "Airbags", icon: "bi-shield-check" },
    { key: "abs", label: "ABS brakes", icon: "bi-sliders" },
    { key: "backup_camera", label: "Backup camera", icon: "bi-camera-video" },
    { key: "blind_spot_monitor", label: "Blind spot monitor", icon: "bi-eye" },
    { key: "traction_control", label: "Traction control", icon: "bi-snow" },
  ],
  Comfort: [
    { key: "ac", label: "Air conditioning", icon: "bi-thermometer-snow" },
    { key: "premium_audio", label: "Premium audio", icon: "bi-music-note-beamed" },
    { key: "bluetooth", label: "Bluetooth", icon: "bi-bluetooth" },
    { key: "usb_ports", label: "USB charging", icon: "bi-usb-plug" },
    { key: "sunroof", label: "Sunroof", icon: "bi-brightness-high" },
  ],
  Convenience: [
    { key: "keyless_entry", label: "Keyless entry", icon: "bi-key" },
    { key: "push_start", label: "Push-button start", icon: "bi-power" },
    { key: "parking_sensors", label: "Parking sensors", icon: "bi-broadcast" },
    { key: "cruise_control", label: "Cruise control", icon: "bi-speedometer2" },
    { key: "auto_headlights", label: "Automatic headlights", icon: "bi-lightbulb" },
  ],
};

/** The features this car has, in catalogue order. */
export function activeFeatures(features = {}) {
  // The car form saves { Safety: { airbags: true } }; accept lower-case group names too.
  const has = (group, key) => (features[group] ?? features[group.toLowerCase()])?.[key] === true;
  return Object.entries(FEATURE_CATEGORIES).flatMap(([group, items]) => items.filter((f) => has(group, f.key)));
}

export const EMPTY_CAR = {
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
  features_json: { Safety: {}, Comfort: {}, Convenience: {} },
};

/** API car → form state (nulls become empty strings for controlled inputs). */
export const carToForm = (car) => ({
  ...Object.fromEntries(Object.keys(EMPTY_CAR).map((k) => [k, car[k] ?? ""])),
  features_json: { ...EMPTY_CAR.features_json, ...(car.features_json ?? {}) },
});

/** Form state → API body: numbers as numbers, empty optional fields as null, only true features kept. */
export function formToCar(data) {
  const optional = (v) => (v === "" || v == null ? null : v);
  const features = Object.fromEntries(
    Object.entries(data.features_json ?? {}).map(([cat, items]) => [
      cat,
      Object.fromEntries(Object.entries(items ?? {}).filter(([, on]) => on === true)),
    ])
  );
  return {
    brand: data.brand.trim(),
    model: data.model.trim(),
    year: Number(data.year),
    car_type: data.car_type.trim(),
    city: data.city.trim(),
    price_per_day: Number(data.price_per_day),
    description: optional(data.description?.trim()),
    seats: data.seats === "" ? null : Number(data.seats),
    transmission: optional(data.transmission),
    fuel_type: optional(data.fuel_type),
    features_json: features,
  };
}
