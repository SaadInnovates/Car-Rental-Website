import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { verifyEmail, resendVerificationEmail } from "../services/authService";
import "../styles/VerifyEmailPage.css";

const VerifyEmailPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState("Verifying your email...");
  const [showResend, setShowResend] = useState(false);
  const [emailInput, setEmailInput] = useState("");

  useEffect(() => {
    const token = new URLSearchParams(location.search).get("token");

    if (!token) {
      setTimeout(() => {
        setStatus("Invalid verification link.");
        navigate("/signup");
      }, 0);
      return;
    }

    const verify = async () => {
      try {
        const res = await verifyEmail(token);
        setStatus(res?.message || "Email verified successfully!");
        setTimeout(() => navigate("/login"), 2000);
      } catch (err) {
        setStatus(err?.message || "Invalid or expired verification link.");
        setShowResend(true);
      }
    };

    verify();
  }, [location.search, navigate]);

  const handleResend = async () => {
    if (!emailInput) {
      setStatus("Please enter your email to resend verification.");
      return;
    }

    try {
      await resendVerificationEmail(emailInput);
      setStatus("Verification email resent! Please check your inbox.");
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
