import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import axios from "axios";
import "../styles/SupportTicket.css";
import { useNavigate, useLocation } from "react-router-dom";

const API_BASE = "http://localhost:5000/api/support";

const SupportTicket = () => {
  const { user } = useContext(AuthContext);

  const navigate = useNavigate();
  const location = useLocation();

  // 🔙 where to return after submit / close
  const returnTo = location.state?.from || "/";

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleClose = () => {
    navigate(returnTo);
  };

  const submitTicket = async (e) => {
    e.preventDefault();
    if (!user) return alert("Please log in to contact support");

    setLoading(true);
    try {
      const token = localStorage.getItem("token");

      await axios.post(
        `${API_BASE}/`,
        { subject, message },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSuccess(true);

      // ⏱ show success briefly, then go back
      setTimeout(() => {
        navigate(returnTo);
      }, 1800);
    } catch (err) {
      console.error(err);
      alert("Failed to submit ticket");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="support-modal">
      <div className="modal-backdrop" onClick={handleClose} />

      <div className="modal-card">
        <div className="modal-header">
          <h3>Contact Support</h3>
          <button onClick={handleClose} className="close-btn">
            ✕
          </button>
        </div>

        {success ? (
          <div className="success-state">
            <div className="checkmark">✓</div>
            <h4>Ticket submitted!</h4>
            <p>Our support team will respond within 24 hours.</p>
          </div>
        ) : (
          <form onSubmit={submitTicket}>
            <div className="form-group">
              <label>Subject</label>
              <input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary"
                required
              />
            </div>

            <div className="form-group">
              <label>Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows="5"
                placeholder="Describe your issue"
                required
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleClose}
                disabled={loading}
              >
                Cancel
              </button>

              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? "Submitting..." : "Submit ticket"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default SupportTicket;
