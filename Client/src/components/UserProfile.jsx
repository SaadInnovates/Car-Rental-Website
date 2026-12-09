import { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { meApi } from "../api";
import { DEFAULT_AVATAR, fallbackImage, imageOr, MAX_PHOTO_MB } from "../config";
import "../styles/UserProfile.css";

const formatDate = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

const UserProfile = () => {
  const navigate = useNavigate();
  const { user, updateUser, logout } = useContext(AuthContext);

  const [bookings, setBookings] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ name: user?.name ?? "", phone: user?.phone ?? "" });
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    meApi
      .bookings({ limit: 5 })
      .then((res) => setBookings(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!editMode && user) setForm({ name: user.name ?? "", phone: user.phone ?? "" });
  }, [user, editMode]);

  const fail = (err) => setNotice({ type: "error", text: err.message });

  const handleAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) return fail(new Error(`Photos must be ${MAX_PHOTO_MB} MB or smaller.`));
    setAvatarBusy(true);
    try {
      updateUser(await meApi.setAvatar(file));
      setNotice({ type: "success", text: "Profile photo updated." });
    } catch (err) {
      fail(err);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setNotice(null);
    try {
      updateUser(await meApi.update({ name: form.name, phone: form.phone }));
      setEditMode(false);
      setNotice({ type: "success", text: "Profile saved." });
    } catch (err) {
      fail(err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const password = window.prompt("This permanently deletes your account, cars and bookings.\nEnter your password to confirm:");
    if (!password) return;
    try {
      await meApi.remove(password);
      logout();
      navigate("/signup");
    } catch (err) {
      fail(err);
    }
  };

  if (!user) return <p className="loading">Loading...</p>;

  return (
    <div className="profile-dashboard">
      <div className="profile-sidebar">
        <label className="avatar-click" title="Change photo">
          <img
            src={imageOr(user.profile_image, DEFAULT_AVATAR)}
            onError={fallbackImage(DEFAULT_AVATAR)}
            className="profile-avatar"
            alt="Profile"
            style={{ opacity: avatarBusy ? 0.5 : 1 }}
          />
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={handleAvatar} hidden />
        </label>
        <small className="muted">Click the photo to change it</small>

        <h2>{user.name}</h2>
        <p>{user.email}</p>

        <button className="btn secondary" onClick={() => setEditMode(!editMode)}>
          {editMode ? "Cancel" : "Edit Profile"}
        </button>
        <button className="btn danger" onClick={handleDelete}>
          Delete Account
        </button>
      </div>

      <div className="profile-form-card">
        <h3>Profile Settings</h3>
        {notice && <div className={`alert ${notice.type === "error" ? "alert-danger" : "alert-success"}`}>{notice.text}</div>}

        <div className="form-grid">
          <div>
            <label htmlFor="profile-name">Name</label>
            <input
              id="profile-name"
              disabled={!editMode}
              value={form.name}
              maxLength={100}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="profile-phone">Phone</label>
            <input
              id="profile-phone"
              type="tel"
              disabled={!editMode}
              value={form.phone}
              maxLength={20}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="full">
            <label htmlFor="profile-email">Email</label>
            <input id="profile-email" disabled value={user.email} />
          </div>
        </div>

        {editMode && (
          <button className="btn primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        )}
      </div>

      <div className="profile-history">
        <h3>Recent Rentals</h3>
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
