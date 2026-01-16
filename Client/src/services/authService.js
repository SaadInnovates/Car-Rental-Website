import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Auth APIs
export const signupUser = (data) => API.post("/auth/register", data);
export const loginUser = (data) => API.post("/auth/login", data);

export const verifyEmail = async (token) => {
  try {
    const response = await API.get(`/auth/verify-email?token=${token}`);

    console.log("Email verification response:", response.data);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Verification failed");
  }
};

export const resendVerificationEmail = async (email) => {
  try {
    const response = await API.post("/auth/resend-verification", {
      email,
    });
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to resend verification email"
    );
  }
};

export default API;

const API_BASE = "http://localhost:5000/api/auth";

export const requestPasswordResetEmail = (email) =>
  axios.post(`${API_BASE}/request-password-reset`, { email });

export const resetPassword = (token, password) =>
  axios.post(`${API_BASE}/reset-password`, { token, password });
