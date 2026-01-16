import axios from "axios";

// Create Axios instance with base URL
const instance = axios.create({
  baseURL: "http://localhost:5000/api", // Replace with your backend URL
  headers: {
    "Content-Type": "application/json",
  },
});

// Optional: attach token dynamically from localStorage (works with AuthContext)
instance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token"); // AuthContext stores token here
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export default instance;
