import { useState } from "react";
import { authApi } from "../api";
import "../styles/AuthForm.css";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [alert, setAlert] = useState({ message: "", type: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert({ message: "", type: "" });

    try {
      await authApi.forgotPassword(email);
      setAlert({
        message: "If an account uses that email, a reset link is on its way. It works for 1 hour.",
        type: "success",
      });
      setEmail("");
    } catch (err) {
      setAlert({ message: err.message, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Forgot Password</h2>
        {alert.message && (
          <div className={`alert-box ${alert.type}`}>{alert.message}</div>
        )}
        <input
          type="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? "Sending..." : "Send Reset Link"}
        </button>
      </form>
    </div>
  );
};

export default ForgotPassword;
