import { useContext } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const RANK = { user: 0, host: 1, admin: 2 };

/**
 * Renders children only for signed-in users whose role is at least `role` (user < host < admin).
 * The server enforces the same rules; this only keeps people out of screens they can't use.
 */
const RoleRoute = ({ role = "user", children }) => {
  const { user, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (RANK[user.role] < RANK[role]) return <Navigate to="/" replace />;
  return children;
};

export default RoleRoute;
