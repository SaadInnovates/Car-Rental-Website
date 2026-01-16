import "../styles/HowItWorks.css";
import { Link } from "react-router-dom";

const HowItWorks = () => {
  return (
    <main className="howitworks">
      {/* HERO */}
      <section className="hiw-hero">
        <div className="container hiw-hero-grid">
          <div className="hiw-hero-content">
            <h1>How AUTOINNOVATES works</h1>
            <p>
              Skip the rental counter. Book unique cars from trusted local hosts
              — delivered to you or ready nearby.
            </p>

            <Link to="/cars" className="hiw-btn">
              Find the perfect car
            </Link>
          </div>

          <div className="hiw-hero-image">
            <img src="images/why-image.jpg" alt="Car rental app" />
          </div>
        </div>
      </section>

      {/* WHY AUTOINNOVATES */}
      <section className="hiw-why">
        <div className="container">
          <h2 className="hiw-title">Why choose AUTOINNOVATES?</h2>

          <div className="hiw-why-grid">
            <div className="hiw-why-item">
              <h3>Airport pickup, simplified</h3>
              <p>
                Pick up cars directly from airport parking — no counters, no
                lines, no stress.
              </p>
            </div>

            <div className="hiw-why-item">
              <h3>Hosted by locals</h3>
              <p>
                Rent from verified local hosts who care about your experience.
              </p>
            </div>

            <div className="hiw-why-item">
              <h3>Protected every trip</h3>
              <p>
                24/7 customer support, roadside assistance, and flexible
                protection plans.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW TO BOOK */}
      <section className="hiw-steps">
        <div className="container">
          <h2 className="hiw-title">How to book a car</h2>

          <div className="hiw-steps-grid">
            <div className="hiw-step">
              <span>1</span>
              <h3>Find the perfect car</h3>
              <p>
                Enter your location and dates, browse cars, and read reviews
                from previous guests.
              </p>
            </div>

            <div className="hiw-step">
              <span>2</span>
              <h3>Choose pickup or delivery</h3>
              <p>
                Pick up nearby or get the car delivered to airports, hotels, or
                your home.
              </p>
            </div>

            <div className="hiw-step">
              <span>3</span>
              <h3>Hit the road</h3>
              <p>Check in with the app, unlock the car, and enjoy the drive.</p>
            </div>
          </div>
        </div>
      </section>

      {/* PROTECTION */}
      <section className="hiw-protection">
        <div className="container">
          <h2 className="hiw-title">You're protected</h2>

          <div className="hiw-protection-grid">
            <div>
              <h3>Damage protection</h3>
              <p>
                Choose from multiple protection plans for peace of mind on every
                trip.
              </p>
            </div>

            <div>
              <h3>Liability insurance</h3>
              <p>
                Trips include third-party liability coverage where required by
                law.
              </p>
            </div>

            <div>
              <h3>24/7 support</h3>
              <p>
                Our support team and roadside assistance are always available.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="hiw-cta">
        <div className="container">
          <h2>Ready to drive?</h2>
          <Link to="/cars" className="hiw-btn hiw-btn-light">
            Browse cars
          </Link>
        </div>
      </section>
    </main>
  );
};

export default HowItWorks;
