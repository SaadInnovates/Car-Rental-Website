// App.jsx
import { Routes, Route } from "react-router-dom";

// Components
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import Carousel from "./components/Carousel";
import CarCardsSection from "./components/CarCardsSection";
import About from "./components/About";
import HowItWorks from "./components/HowItWorks";

// Auth & User Pages
import AuthForm from "./components/AuthForm";
import VerifyEmailPage from "./components/VerifyEmailPage";
import UserProfile from "./components/UserProfile";
import ForgotPassword from "./components/ForgotPassword";
import ResetPassword from "./components/ResetPassword";

// Host Pages
import BecomeHost from "./components/BecomeHost";
import HostDashboard from "./components/HostDashboard";
import AddCar from "./components/AddCar";
import EditCar from "./components/EditCar";

// Car Browsing
import Cars from "./components/Cars";
import CarDetails from "./components/CarDetails";
import MyBookingsPage from "./components/MyBookingsPage";

// Support Pages
import SupportTicket from "./components/SupportTicket";
import MyTickets from "./components/MyTickets";
import AdminReplyPage from "./components/AdminReplyPage";

// Admin Pages
import AdminDashboard from "./components/AdminDashboard";

// Routes Protection
import PrivateRoute from "./routes/PrivateRoute";
import AdminRoute from "./routes/AdminRoute";
import HostRoute from "./components/HostRoute";

const App = () => {
  return (
    <>
      {/* Navbar */}
      <Navbar />

      {/* Scroll to top on route change */}
      <ScrollToTop />

      {/* Application Routes */}
      <Routes>
        {/* Home Page */}
        <Route
          path="/"
          element={
            <>
              <Carousel />
              <CarCardsSection />
            </>
          }
        />

        {/* Public Pages */}
        <Route path="/about" element={<About />} />
        <Route path="/how-it-works" element={<HowItWorks />} />

        {/* Authentication */}
        <Route path="/login" element={<AuthForm />} />
        <Route path="/signup" element={<AuthForm />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Cars */}
        <Route path="/cars" element={<Cars />} />
        <Route path="/cars/:id" element={<CarDetails />} />

        {/* User Protected Routes */}
        <Route
          path="/profile"
          element={
            <PrivateRoute>
              <UserProfile />
            </PrivateRoute>
          }
        />
        <Route
          path="/become-host"
          element={
            <PrivateRoute>
              <BecomeHost />
            </PrivateRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <PrivateRoute>
              <MyBookingsPage />
            </PrivateRoute>
          }
        />
        <Route
          path="/support"
          element={
            <PrivateRoute>
              <MyTickets />
            </PrivateRoute>
          }
        />
        <Route
          path="/support/new"
          element={
            <PrivateRoute>
              <SupportTicket />
            </PrivateRoute>
          }
        />

        {/* Host Routes */}
        <Route
          path="/host/dashboard"
          element={
            <HostRoute>
              <HostDashboard />
            </HostRoute>
          }
        />

        <Route
          path="/host/add-car"
          element={
            <HostRoute>
              <AddCar />
            </HostRoute>
          }
        />

        <Route
          path="/host/edit-car/:id"
          element={
            <HostRoute>
              <EditCar />
            </HostRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/add-car"
          element={
            <AdminRoute>
              <AddCar />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/edit-car/:id"
          element={
            <AdminRoute>
              <EditCar />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/reply/:ticketId"
          element={
            <AdminRoute>
              <AdminReplyPage />
            </AdminRoute>
          }
        />

        {/* Fallback Route */}
        <Route
          path="*"
          element={<h2 className="text-center mt-5">Page Not Found</h2>}
        />
      </Routes>

      {/* Footer */}
      <Footer />
    </>
  );
};

export default App;
