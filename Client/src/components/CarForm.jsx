import "../styles/CarForm.css";

const CarForm = ({
  data,
  setData,
  onSubmit,
  loading,
  images = [],
  uploadImage,
  deleteImage,
  imageUploading = false,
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
          min="1950" max="2100"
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
          min="0.01" step="0.01"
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
          min="1" max="60"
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
            {imageUploading ? "Uploading..." : "Upload Car Image"}
            <input
              type="file"
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={imageUploading}
              hidden
            />
          </label>
          <small className="text-muted d-block">JPEG, PNG, WebP or AVIF, up to 25 MB each, max 10 photos.</small>

          {images.length === 0 ? (
            <p className="no-images">No image uploaded yet.</p>
          ) : (
            <div className="image-preview-grid full">
              {images.map((img) => (
                <div className="image-preview-card" key={img.id}>
                  <img src={img.image_url} alt="Car" />
                  {deleteImage && (
                    <button
                      type="button"
                      className="delete-image-btn"
                      aria-label="Delete photo"
                      onClick={() => deleteImage(img.id)}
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
