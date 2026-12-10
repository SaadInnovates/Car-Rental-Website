// App.jsx
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";

// Components
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import HomeFilm from "./components/HomeFilm";
import CarCardsSection from "./components/CarCardsSection";
const About = lazy(() => import("./components/About"));
const HowItWorks = lazy(() => import("./components/HowItWorks"));

// Auth & User Pages
const AuthForm = lazy(() => import("./components/AuthForm"));
const VerifyEmailPage = lazy(() => import("./components/VerifyEmailPage"));
const UserProfile = lazy(() => import("./components/UserProfile"));
const ForgotPassword = lazy(() => import("./components/ForgotPassword"));
const ResetPassword = lazy(() => import("./components/ResetPassword"));

// Host Pages
const BecomeHost = lazy(() => import("./components/BecomeHost"));
const HostDashboard = lazy(() => import("./components/HostDashboard"));
const AddCar = lazy(() => import("./components/AddCar"));
const EditCar = lazy(() => import("./components/EditCar"));

// Car Browsing
const Cars = lazy(() => import("./components/Cars"));
const CarDetails = lazy(() => import("./components/CarDetails"));
const MyBookingsPage = lazy(() => import("./components/MyBookingsPage"));

// Support Pages
const SupportTicket = lazy(() => import("./components/SupportTicket"));
const MyTickets = lazy(() => import("./components/MyTickets"));
const TicketThread = lazy(() => import("./components/TicketThread"));

// Admin Pages
const AdminDashboard = lazy(() => import("./components/AdminDashboard"));

// Development-only preview of shared components (dropped from production builds)
const DesignPreview = import.meta.env.DEV ? lazy(() => import("./components/DesignPreview")) : null;

// Routes Protection
import RoleRoute from "./routes/RoleRoute";

const App = () => {
  return (
    <>
      {/* Navbar */}
      <Navbar />

      {/* Scroll to top on route change */}
      <ScrollToTop />

      {/* Application Routes */}
      <div id="main" tabIndex={-1} className="tw:min-h-[60vh] tw:outline-none">
      <Suspense fallback={<div className="tw:py-20 tw:text-center tw:text-text-muted" role="status">Loading…</div>}>
      <Routes>
        {/* Home Page */}
        <Route
          path="/"
          element={
            <>
              <HomeFilm />
              <div className="home-after-film">
                <CarCardsSection />
              </div>
            </>
          }
        />

        {DesignPreview && <Route path="/design" element={<DesignPreview />} />}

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
            <RoleRoute>
              <UserProfile />
            </RoleRoute>
          }
        />
        <Route path="/become-host" element={<BecomeHost />} />
        <Route
          path="/my-bookings"
          element={
            <RoleRoute>
              <MyBookingsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/support"
          element={
            <RoleRoute>
              <MyTickets />
            </RoleRoute>
          }
        />
        <Route
          path="/support/:ticketId"
          element={
            <RoleRoute>
              <TicketThread />
            </RoleRoute>
          }
        />
        <Route
          path="/support/new"
          element={
            <RoleRoute>
              <SupportTicket />
            </RoleRoute>
          }
        />

        {/* Host Routes */}
        <Route
          path="/host/dashboard"
          element={
            <RoleRoute role="host">
              <HostDashboard />
            </RoleRoute>
          }
        />

        <Route
          path="/host/add-car"
          element={
            <RoleRoute role="host">
              <AddCar />
            </RoleRoute>
          }
        />

        <Route
          path="/host/edit-car/:id"
          element={
            <RoleRoute role="host">
              <EditCar />
            </RoleRoute>
          }
        />

        {/* Admin Routes */}
        <Route
          path="/admin/dashboard"
          element={
            <RoleRoute role="admin">
              <AdminDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/add-car"
          element={
            <RoleRoute role="admin">
              <AddCar />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/edit-car/:id"
          element={
            <RoleRoute role="admin">
              <EditCar />
            </RoleRoute>
          }
        />
        <Route
          path="/admin/tickets/:ticketId"
          element={
            <RoleRoute role="admin">
              <TicketThread />
            </RoleRoute>
          }
        />

        {/* Fallback Route */}
        <Route
          path="*"
          element={<h2 className="text-center mt-5">Page Not Found</h2>}
        />
      </Routes>
      </Suspense>
      </div>

      {/* Footer */}
      <Footer />
    </>
  );
};

export default App;
