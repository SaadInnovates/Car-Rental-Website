import React, { useContext, useState } from "react";
import { AuthContext } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "../utils/axios"; // our custom axios
import "../styles/BecomeHost.css";

const BecomeHost = () => {
  const { user, login } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleBecomeHost = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      const res = await axios.post("/users/become-host"); // token auto-attached
      const updatedUser = res.data.user;

      // Update AuthContext & localStorage
      login(updatedUser, localStorage.getItem("token"));
      alert("Congratulations! You are now a host.");
      navigate("/host/dashboard");
    } catch (err) {
      alert(err.response?.data?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="become-host-container">
        <h2>Please log in to become a host </h2>
        <p>Sign up or log in to share your car and start earning.</p>
      </div>
    );
  }

  if (user.role === "host") {
    return (
      <div className="become-host-container">
        <h2>You are already a Host </h2>
        <p>Manage your cars and bookings from your dashboard.</p>
        <button
          className="btn btn-primary"
          onClick={() => navigate("/host/dashboard")}
        >
          Go to Host Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="become-host-container">
      <h1>Become a Host</h1>
      <p>Share your car and earn money on your schedule.</p>

      <div className="benefits">
        <div className="benefit">
          <i className="bi bi-cash-coin"></i>
          <span>Earn passive income</span>
        </div>
        <div className="benefit">
          <i className="bi bi-car-front"></i>
          <span>Full control of your car</span>
        </div>
        <div className="benefit">
          <i className="bi bi-shield-check"></i>
          <span>Insurance & support included</span>
        </div>
      </div>

      <button
        className="btn btn-primary become-host-btn"
        onClick={handleBecomeHost}
        disabled={loading}
      >
        {loading ? "Processing..." : "Become a Host"}
      </button>
    </div>
  );
};

export default BecomeHost;
