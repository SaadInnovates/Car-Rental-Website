import React from "react";
import "../styles/Footer.css";
import { Link } from "react-router-dom";

const Footer = ({ user }) => {
  return (
    <footer className="main-footer pt-5 pb-3">
      <div className="container">
        <div className="row">
          {/* Brand */}
          <div className="col-lg-4 col-md-6 mb-4">
            <h5 className="footer-brand">AUTOINNOVATES</h5>
            <p className="footer-tagline">
              The future of mobility, today. Rent the perfect car for any
              adventure.
            </p>

            {/* Social Media (unchanged) */}
            <div className="social-icons">
              <a
                href="https://www.facebook.com/share/1BrDqTQadH/"
                className="social-icon"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="bi bi-facebook"></i>
              </a>

              <a
                href="https://www.instagram.com/m_saad_.zubair?igsh=MTR4bWp1ejhweGY1cg=="
                className="social-icon"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="bi bi-instagram"></i>
              </a>

              <a
                href="https://www.linkedin.com/in/muhammad-saad-zubair-023a90292"
                className="social-icon"
                target="_blank"
                rel="noopener noreferrer"
              >
                <i className="bi bi-linkedin"></i>
              </a>
            </div>
          </div>

          {/* Discover */}
          <div className="col-lg-4 col-md-6 mb-4">
            <h6 className="footer-heading">Discover</h6>
            <ul className="list-unstyled">
              <li>
                <Link to="/cars" className="footer-link">
                  Monthly Rentals
                </Link>
              </li>
            </ul>
          </div>

          {/* Company / Hosting */}
          <div className="col-lg-4 col-md-6 mb-4">
            <h6 className="footer-heading">Company</h6>
            <ul className="list-unstyled">
              <li>
                <Link to="/about" className="footer-link">
                  About Us
                </Link>
              </li>

              <li>
                {user?.role === "host" ? (
                  <Link to="/host/dashboard" className="footer-link">
                    <i className="bi bi-speedometer me-2"></i>
                    Host Dashboard
                  </Link>
                ) : (
                  <Link to="/become-host" className="footer-link">
                    <i className="bi bi-car me-2"></i>
                    Become a Host
                  </Link>
                )}
              </li>
            </ul>
          </div>
        </div>

        <hr className="my-3 footer-divider" />

        {/* Bottom Bar */}
        <div className="row align-items-center text-center text-md-start">
          <div className="col-md-6">
            <p className="copyright-text mb-2 mb-md-0">
              © 2024 AUTOINNOVATES, Inc. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
