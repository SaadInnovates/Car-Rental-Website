import { Navigate } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

const AdminRoute = ({ children }) => {
  const { user, loading } = useContext(AuthContext);

  // Optional: show loader while auth loads
  if (loading) return null;

  return user?.role === "admin" ? children : <Navigate to="/" />;
};

export default AdminRoute;
