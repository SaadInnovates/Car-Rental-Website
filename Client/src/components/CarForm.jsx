import "../styles/CarForm.css";

const CarForm = ({
  data,
  setData,
  onSubmit,
  loading,
  images = [],
  uploadImage,
  setImages,
  categories = {}, // feature categories passed from parent
}) => {
  const handleChange = (e) => {
    setData({ ...data, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file && uploadImage) {
      uploadImage(file);
      e.target.value = ""; // reset input
    }
  };

  // Updated: toggle feature in nested structure
  const toggleFeature = (category, key) => {
    setData({
      ...data,
      features_json: {
        ...data.features_json,
        [category]: {
          ...data.features_json?.[category],
          [key]: !data.features_json?.[category]?.[key],
        },
      },
    });
  };

  return (
    <form className="modern-form" onSubmit={onSubmit}>
      {/* Brand & Model */}
      <div className="form-row">
        <input
          name="brand"
          value={data.brand || ""}
          onChange={handleChange}
          placeholder="Brand"
          required
        />
        <input
          name="model"
          value={data.model || ""}
          onChange={handleChange}
          placeholder="Model"
          required
        />
      </div>

      {/* Year & Car Type */}
      <div className="form-row">
        <input
          name="year"
          type="number"
          value={data.year || ""}
          onChange={handleChange}
          placeholder="Year"
          required
        />
        <input
          name="car_type"
          value={data.car_type || ""}
          onChange={handleChange}
          placeholder="Car Type"
          required
        />
      </div>

      {/* City & Price */}
      <div className="form-row">
        <input
          name="city"
          value={data.city || ""}
          onChange={handleChange}
          placeholder="City"
          required
        />
        <input
          name="price_per_day"
          type="number"
          value={data.price_per_day || ""}
          onChange={handleChange}
          placeholder="Price / Day"
          required
        />
      </div>

      {/* Seats, Transmission, Fuel Type */}
      <div className="form-row">
        <input
          name="seats"
          type="number"
          value={data.seats || ""}
          onChange={handleChange}
          placeholder="Seats"
          required
        />
        <input
          name="transmission"
          value={data.transmission || ""}
          onChange={handleChange}
          placeholder="Transmission (e.g., Manual/Automatic)"
          required
        />
        <input
          name="fuel_type"
          value={data.fuel_type || ""}
          onChange={handleChange}
          placeholder="Fuel Type (e.g., Petrol/Diesel/EV)"
          required
        />
      </div>

      {/* Description */}
      <textarea
        name="description"
        value={data.description || ""}
        onChange={handleChange}
        placeholder="Description (optional)"
      />

      {/* Feature selection */}
      {categories && (
        <div className="features-section">
          <h4>Car Features</h4>
          {Object.entries(categories).map(([categoryName, features]) => (
            <div key={categoryName} className="feature-category">
              <h5>{categoryName}</h5>
              <div className="feature-options">
                {features.map((f) => (
                  <label key={f.key} className="feature-checkbox">
                    <input
                      type="checkbox"
                      checked={
                        data.features_json?.[categoryName]?.[f.key] || false
                      }
                      onChange={() => toggleFeature(categoryName, f.key)}
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Image upload */}
      {uploadImage && (
        <div className="image-upload-section">
          <label className="upload-btn">
            Upload Car Image
            <input
              type="file"
              onChange={handleFileChange}
              accept="image/*"
              hidden
            />
          </label>

          {images.length === 0 ? (
            <p className="no-images">No image uploaded yet.</p>
          ) : (
            <div className="image-preview-grid full">
              {images.map((img) => (
                <div className="image-preview-card" key={img.id}>
                  <img
                    src={`http://localhost:5000/${img.image_url}`}
                    alt="Car"
                  />
                  {setImages && (
                    <button
                      type="button"
                      className="delete-image-btn"
                      onClick={async () => {
                        if (
                          !window.confirm(
                            "Are you sure you want to delete this image?"
                          )
                        )
                          return;
                        try {
                          await fetch(
                            `http://localhost:5000/api/host/cars/${img.car_id}/image/${img.id}`,
                            {
                              method: "DELETE",
                              headers: {
                                Authorization: `Bearer ${localStorage.getItem(
                                  "token"
                                )}`,
                              },
                            }
                          );
                          setImages(images.filter((i) => i.id !== img.id));
                        } catch (err) {
                          console.error(err);
                          alert("Failed to delete image");
                        }
                      }}
                    >
                      &times;
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Submit */}
      <button className="btn primary" disabled={loading}>
        {loading ? "Saving..." : "Save Car"}
      </button>
    </form>
  );
};

export default CarForm;
