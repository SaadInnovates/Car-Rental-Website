import { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { supportApi } from "../api";
import "../styles/SupportTicket.css";
import { useNavigate, useLocation } from "react-router-dom";

/** Used as a page (/support/new) and as a modal from a car page (onClose given). */
const SupportTicket = ({ onClose, carId }) => {
  const { user } = useContext(AuthContext);

  const navigate = useNavigate();
  const location = useLocation();

  // 🔙 where to return after submit / close
  const returnTo = location.state?.from || "/";

  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleClose = () => (onClose ? onClose() : navigate(returnTo));

  const submitTicket = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return;
    }

    setLoading(true);
    setError("");
    try {
      const fullMessage = carId ? `${message}\n\n(Sent from the page of car #${carId})` : message;
      await supportApi.create({ subject, message: fullMessage });
      setSuccess(true);
      setTimeout(handleClose, 1800);
    } catch (err) {
      setError(err.message);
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
            <p>We'll reply by email. You can follow it under Support.</p>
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
                minLength={3}
                maxLength={200}
              />
            </div>

            <div className="form-group">
              <label>Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows="5"
                placeholder="Describe your issue (at least 10 characters)"
                required
                minLength={10}
                maxLength={5000}
              />
            </div>

            {error && <div className="alert alert-danger">{error}</div>}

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
