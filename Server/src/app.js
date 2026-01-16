import express from "express";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import hostRoutes from "./routes/hostRoutes.js";
import carRoutes from "./routes/carRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import supportRoutes from "./routes/supportRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import invoiceRoutes from "./routes/invoiceRoutes.js";
import adminRoutes from "./routes/adminRoutes.js"; // <-- import admin routes

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use("/images", express.static("public/images"));

// Routes
app.use("/api/auth", authRoutes); // Authentication routes
app.use("/api/users", userRoutes); // User profile & bookings
app.use("/api/host", hostRoutes); // Host dashboard, car CRUD
app.use("/api/cars", carRoutes); // Browse, search, car details
app.use("/api/bookings", bookingRoutes); // Booking creation, cancellation, user bookings
app.use("/api/reviews", reviewRoutes); // Write, edit, delete reviews
app.use("/api/support", supportRoutes); // Support tickets & admin replies
app.use("/api/payments", paymentRoutes); // Payment & invoice download
app.use("/api/invoices", invoiceRoutes); // Invoice generation & download

// Admin Routes
app.use("/api/admin", adminRoutes); //  admin routes

export default app;
