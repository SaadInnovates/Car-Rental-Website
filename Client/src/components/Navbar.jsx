import React, { useState, useRef, useEffect, useContext } from "react";
import "../styles/Navbar.css";
import { AuthContext } from "../context/AuthContext";
import { Link, useNavigate, useLocation } from "react-router-dom";

const Navbar = () => {
  const location = useLocation();
  const isHome = location.pathname === "/";

  const { user, logout } = useContext(AuthContext);
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/login");
  };

  return (
    <>
      {/* Top Banner (not on the home page, where the film starts at the very top) */}
      {!isHome && (
        <div className="top-banner">
          <Link to="/cars">
            Introducing flexible and affordable monthly rentals
          </Link>
        </div>
      )}

      {/* Main Navigation */}
      <nav className={`navbar navbar-light main-navbar${isHome ? " main-navbar--home" : ""}`}>
        <div className="container-fluid px-4">
          {/* Logo */}
          <Link className="navbar-brand" to="/">
            <div className="turo-logo">AUTOINNOVATES</div>
          </Link>

          {/* Right side buttons */}
          <div className="d-flex align-items-center gap-3">
            <Link
              to="/how-it-works"
              className="btn why-choose-btn"
              onClick={() => setOpen(false)}
            >
              Why choose AUTOINNOVATES
            </Link>

            {/* Dropdown */}
            <div className="dropdown" ref={dropdownRef}>
              <button
                className="icon-button d-flex align-items-center gap-2"
                onClick={() => setOpen((prev) => !prev)}
                aria-expanded={open}
              >
                <i className="bi bi-list menu-icon"></i>
                <i className="bi bi-person-circle user-icon"></i>
              </button>

              {open && (
                <ul
                  className="dropdown-menu dropdown-menu-end show shadow"
                  style={{ minWidth: "240px" }}
                >
                  {/* ================= AUTH SECTION ================= */}
                  {!user ? (
                    <>
                      <li>
                        <Link
                          className="dropdown-item py-2"
                          to="/login"
                          onClick={() => setOpen(false)}
                        >
                          Log in
                        </Link>
                      </li>
                      <li>
                        <Link
                          className="dropdown-item py-2"
                          to="/signup"
                          onClick={() => setOpen(false)}
                        >
                          Sign up
                        </Link>
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        <Link
                          className="dropdown-item py-2"
                          to="/profile"
                          onClick={() => setOpen(false)}
                        >
                          <i className="bi bi-person me-2"></i>
                          User Profile
                        </Link>
                      </li>

                      {user?.role === "admin" && (
                        <li>
                          <Link
                            className="dropdown-item py-2"
                            to="/admin/dashboard"
                            onClick={() => setOpen(false)}
                          >
                            <i className="bi bi-shield-lock me-2"></i>
                            Admin Dashboard
                          </Link>
                        </li>
                      )}

                      <li>
                        <Link
                          className="dropdown-item py-2"
                          to="/my-bookings"
                          onClick={() => setOpen(false)}
                        >
                          <i className="bi bi-calendar-check me-2"></i>
                          My Bookings
                        </Link>
                      </li>

                      <li>
                        <Link
                          className="dropdown-item py-2"
                          to="/support/new"
                          state={{ from: location.pathname }}
                          onClick={() => setOpen(false)}
                        >
                          <i className="bi bi-headset me-2"></i>
                          Support
                        </Link>
                      </li>

                      <li>
                        <button
                          className="dropdown-item py-2 text-danger"
                          onClick={handleLogout}
                        >
                          <i className="bi bi-box-arrow-right me-2"></i>
                          Logout
                        </button>
                      </li>
                    </>
                  )}

                  <li>
                    <hr className="dropdown-divider my-2" />
                  </li>

                  {/* ================= STATIC LINKS ================= */}

                  <li>
                    <Link
                      className="dropdown-item py-2"
                      to="/"
                      onClick={() => setOpen(false)}
                    >
                      <i className="bi bi-house-door me-2"></i>
                      Home
                    </Link>
                  </li>
                  <li>
                    {user?.role === "host" || user?.role === "admin" ? (
                      <Link
                        className="dropdown-item py-2"
                        to="/host/dashboard"
                        onClick={() => setOpen(false)}
                      >
                        <i className="bi bi-speedometer me-2"></i>
                        Host Dashboard
                      </Link>
                    ) : (
                      <Link
                        className="dropdown-item py-2"
                        to="/become-host"
                        onClick={() => setOpen(false)}
                      >
                        <i className="bi bi-car me-2"></i>
                        Become a Host
                      </Link>
                    )}
                  </li>

                  <li>
                    <hr className="dropdown-divider my-2" />
                  </li>

                  <li>
                    <Link
                      className="dropdown-item py-2"
                      to="/how-it-works"
                      onClick={() => setOpen(false)}
                    >
                      <i className="bi bi-award me-2"></i>
                      Why choose AUTOINNOVATES
                    </Link>
                  </li>

                  <li>
                    <Link
                      className="dropdown-item py-2"
                      to="/cars"
                      onClick={() => setOpen(false)}
                    >
                      <i className="bi bi-car-front me-2"></i>
                      Browse Cars
                    </Link>
                  </li>

                  <Link
                    className="dropdown-item py-2"
                    to="/support"
                    onClick={() => setOpen(false)}
                  >
                    <i className="bi bi-headset me-2"></i> View Your Support
                    Tickets
                  </Link>
                </ul>
              )}
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Navbar;
