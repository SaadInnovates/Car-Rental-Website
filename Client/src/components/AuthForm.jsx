import { useState, useEffect, useContext } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import "../styles/AuthForm.css";
import { signupUser, loginUser } from "../services/authService";
import { AuthContext } from "../context/AuthContext";

const AuthForm = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [alert, setAlert] = useState({ message: "", type: "" });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setIsLogin(location.pathname === "/login");
    setAlert({ message: "", type: "" });
    setShowPassword(false);
  }, [location.pathname]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setAlert({ message: "", type: "" });
    setLoading(true);

    try {
      if (isLogin) {
        const res = await loginUser({
          email: formData.email,
          password: formData.password,
        });

        if (!res.data.user.is_verified) {
          setAlert({
            message: "Please verify your email before logging in.",
            type: "error",
          });
        } else {
          login(res.data.user, res.data.token);
          setAlert({ message: "Login successful!", type: "success" });
          setTimeout(() => navigate("/"), 1200);
        }
      } else {
        await signupUser(formData);
        setAlert({
          message:
            "Signup successful! Check your email to verify your account.",
          type: "success",
        });
        setTimeout(() => {
          setFormData({ name: "", email: "", password: "" });
          navigate("/login");
        }, 3000);
      }
    } catch (err) {
      setAlert({
        message:
          err.response?.data?.message || "Server error. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>{isLogin ? "Welcome Back" : "Create Account"}</h2>

        {/* Alert Box */}
        {alert.message && (
          <div className={`alert-box ${alert.type}`}>{alert.message}</div>
        )}

        {/* Name Input */}
        {!isLogin && (
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            value={formData.name}
            onChange={handleChange}
            required
          />
        )}

        {/* Email Input */}
        <input
          type="email"
          name="email"
          placeholder="Email Address"
          value={formData.email}
          onChange={handleChange}
          required
        />

        {/* Password Input with Eye Icon */}
        <div className="password-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            required
            minLength={6}
          />
          <span
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <FaEyeSlash /> : <FaEye />}
          </span>
        </div>

        {/* Forgot Password Link */}
        {isLogin && (
          <div className="forgot-password">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
        )}

        {/* Submit Button */}
        <button type="submit" disabled={loading}>
          {loading ? "Processing..." : isLogin ? "Login" : "Sign Up"}
        </button>

        {/* Toggle Login/Signup */}
        <p className="toggle-text">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <span onClick={() => navigate(isLogin ? "/signup" : "/login")}>
            {isLogin ? " Sign Up" : " Login"}
          </span>
        </p>
      </form>
    </div>
  );
};

export default AuthForm;
