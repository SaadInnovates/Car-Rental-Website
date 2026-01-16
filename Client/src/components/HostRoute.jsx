import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const HostRoute = ({ children }) => {
  const { user, token } = useContext(AuthContext);

  if (!token) {
    // Not logged in
    return <Navigate to="/login" replace />;
  }

  if (!user || (user.role !== "host" && user.role !== "admin")) {
    // Logged in but not a host
    return <Navigate to="/" replace />;
  }

  return children;
};

export default HostRoute;
