import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import "../styles/UserProfile.css";

const UserProfile = () => {
  const navigate = useNavigate();
  const { user: authUser, token, logout } = useContext(AuthContext);

  const [user, setUser] = useState(authUser || null);
  const [bookings, setBookings] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const [formData, setFormData] = useState({
    name: authUser?.name || "",
    phone: authUser?.phone || "",
    email: authUser?.email || "",
  });

  /* ================= HELPERS ================= */
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const handleAuthError = (message) => {
    if (
      message?.includes("Token expired") ||
      message?.includes("Invalid token")
    ) {
      alert("Session expired. Please login again.");
      logout();
      navigate("/login");
    }
  };

  /* ================= SYNC AUTH USER ================= */
  useEffect(() => {
    if (authUser) {
      setUser(authUser);
      setFormData({
        name: authUser.name || "",
        phone: authUser.phone || "",
        email: authUser.email || "",
      });

      setPreviewImage(
        authUser.profile_image
          ? `http://localhost:5000/${authUser.profile_image}`
          : "http://localhost:5000/images/default-avator.png"
      );
    }
  }, [authUser]);

  /* ================= FETCH PROFILE & BOOKINGS ================= */
  useEffect(() => {
    if (!token) return;

    const fetchProfile = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/users/profile", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message);

        setUser(data);
        setFormData({
          name: data.name || "",
          phone: data.phone || "",
          email: data.email || "",
        });

        setPreviewImage(
          data.profile_image
            ? `http://localhost:5000/${data.profile_image}`
            : "http://localhost:5000/images/default-avator.png"
        );
      } catch (err) {
        console.error("Profile fetch error:", err.message);
        handleAuthError(err.message);
      }
    };

    const fetchBookings = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/users/bookings", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message);

        setBookings(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Bookings fetch error:", err.message);
        handleAuthError(err.message);
      }
    };

    fetchProfile();
    fetchBookings();
  }, [token]);

  /* ================= IMAGE PREVIEW ================= */
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    setImageFile(file);
    if (file) setPreviewImage(URL.createObjectURL(file));
  };

  /* ================= UPDATE PROFILE ================= */
  const handleSave = async () => {
    try {
      const form = new FormData();
      form.append("name", formData.name);
      form.append("phone", formData.phone);
      form.append("email", formData.email);
      if (imageFile) form.append("profile_image", imageFile);

      const res = await fetch("http://localhost:5000/api/users/profile", {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      setUser(data);
      setEditMode(false);
      setImageFile(null);
    } catch (err) {
      console.error("Update profile error:", err.message);
      handleAuthError(err.message);
    }
  };

  /* ================= DELETE ACCOUNT ================= */
  const handleDelete = async () => {
    if (!window.confirm("This will permanently delete your account.")) return;

    try {
      const res = await fetch("http://localhost:5000/api/users/profile", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      logout();
      navigate("/signup");
    } catch (err) {
      console.error("Delete profile error:", err.message);
      handleAuthError(err.message);
    }
  };

  if (!user) return <p className="loading">Loading...</p>;

  return (
    <div className="profile-dashboard">
      {/* LEFT SIDEBAR */}
      <div className="profile-sidebar">
        <label className="avatar-click">
          <img
            src={previewImage || "/default-avatar.png"}
            className="profile-avatar"
            alt="Profile"
          />
          {editMode && (
            <input type="file" accept="image/*" onChange={handleImageChange} />
          )}
        </label>

        <h2>{user.name}</h2>
        <p>{user.email}</p>

        <button
          className="btn secondary"
          onClick={() => setEditMode(!editMode)}
        >
          {editMode ? "Cancel" : "Edit Profile"}
        </button>

        <button className="btn danger" onClick={handleDelete}>
          Delete Account
        </button>
      </div>

      {/* PROFILE FORM */}
      <div className="profile-form-card">
        <h3>Profile Settings</h3>

        <div className="form-grid">
          <div>
            <label>Name</label>
            <input
              disabled={!editMode}
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
          </div>

          <div>
            <label>Phone</label>
            <input
              disabled={!editMode}
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
            />
          </div>

          <div className="full">
            <label>Email</label>
            <input disabled value={formData.email} />
          </div>
        </div>

        {editMode && (
          <button className="btn primary" onClick={handleSave}>
            Save Changes
          </button>
        )}
      </div>

      {/* RENTAL HISTORY */}
      <div className="profile-history">
        <h3>Rental History</h3>

        {bookings.length > 0 ? (
          bookings.map((b) => (
            <div className="history-item" key={b.id}>
              <div>
                <strong>
                  {b.brand} {b.model}
                </strong>
                <p>{b.city}</p>
              </div>
              <div>
                <p>
                  {formatDate(b.start_date)} → {formatDate(b.end_date)}
                </p>
                <span className={`status ${b.status}`}>{b.status}</span>
              </div>
            </div>
          ))
        ) : (
          <p className="muted">No rentals yet</p>
        )}
      </div>
    </div>
  );
};

export default UserProfile;
