import jwt from "jsonwebtoken";
import { getUserByEmail } from "../models/userModel.js";

/**
 * Authenticate JWT and attach fresh user data
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.split(" ")[1];

    if (!token)
      return res.status(401).json({ message: "Access token missing" });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await getUserByEmail(decoded.email);
    if (!user)
      return res.status(401).json({ message: "User no longer exists" });

    if (!user.is_verified)
      return res.status(403).json({ message: "Email not verified" });

    req.user = { id: user.id, role: user.role, email: user.email };
    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);

    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expired" });
    }

    return res.status(401).json({ message: "Invalid token" });
  }
};

export { authenticateToken };
