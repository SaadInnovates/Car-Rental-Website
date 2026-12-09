import { useContext, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../api";
import { AuthContext } from "../context/AuthContext";
import "../styles/VerifyEmailPage.css";

const VerifyEmailPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const hasToken = new URLSearchParams(location.search).has("token");
  const [status, setStatus] = useState(
    hasToken ? "Verifying your email..." : "Enter your email and we'll send you a new verification link."
  );
  const [showResend, setShowResend] = useState(!hasToken);
  const [emailInput, setEmailInput] = useState("");
  const { login } = useContext(AuthContext);
  const started = useRef(false); // tokens are single-use: don't verify twice in StrictMode

  useEffect(() => {
    const token = new URLSearchParams(location.search).get("token");

    if (!token || started.current) return;
    started.current = true;

    authApi
      .verifyEmail(token)
      .then(({ user, token: jwt }) => {
        login(user, jwt); // the link proves the email, so sign them straight in
        setStatus("Email verified! Taking you to the site...");
        setTimeout(() => navigate("/"), 1500);
      })
      .catch((err) => {
        setStatus(err.message);
        setShowResend(true);
      });
  }, [location.search, navigate, login]);

  const handleResend = async () => {
    if (!emailInput) {
      setStatus("Please enter your email to resend verification.");
      return;
    }

    try {
      await authApi.resendVerification(emailInput);
      setStatus("If that account still needs verifying, a new link is on its way. Check your inbox.");
      setShowResend(false);
      setTimeout(() => navigate("/login"), 3000);
    } catch (err) {
      setStatus(
        err?.message || "Failed to resend verification email. Try again later."
      );
    }
  };

  return (
    <div className="verify-email-container">
      <div className="verify-email-card">
        <h2 className="verify-email-status">{status}</h2>

        {showResend && (
          <div className="resend-section">
            <input
              type="email"
              className="resend-input"
              placeholder="Enter your email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              required
            />
            <button className="resend-btn" onClick={handleResend}>
              Resend Verification Email
            </button>
          </div>
        )}

        {!showResend && <p className="verify-email-wait">Please wait...</p>}
      </div>
    </div>
  );
};

export default VerifyEmailPage;
