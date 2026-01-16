import React from "react";
import { motion } from "framer-motion";
import "../styles/About.css";

/* Animation presets */
const fadeUp = {
  hidden: { opacity: 0, y: 40 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const About = () => {
  return (
    <div className="about-modern">
      {/* Hero Section */}
      <section className="hero-section">
        <div className="hero-overlay">
          <div className="container">
            <motion.div
              className="hero-content"
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              transition={{ duration: 0.9 }}
            >
              <h1 className="hero-title">
                Redefining Car Sharing for the{" "}
                <span className="highlight">Modern World</span>
              </h1>
              <p className="hero-subtitle">
                Discover the future of mobility with AUTOINNOVATES
              </p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="content-section">
        <div className="container">
          <motion.div
            className="content-grid"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
          >
            <motion.div variants={fadeUp} className="content-image">
              <img
                src="images/range-rover.jpg"
                alt="Modern Electric Vehicle"
                className="rounded-image"
              />
            </motion.div>

            <motion.div variants={fadeUp} className="content-text">
              <div className="section-label">ABOUT US</div>
              <h2>Leading the Mobility Revolution</h2>
              <p>
                AUTOINNOVATES stands at the forefront of the car sharing
                evolution, connecting discerning travelers with exceptional
                vehicles worldwide.
              </p>
              <p>
                We're transforming how people experience mobility through
                sustainability and premium access.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="stats-section">
        <div className="container">
          <motion.div
            className="stats-grid"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
          >
            {["500K+", "120+", "4.8", "98%"].map((stat, index) => (
              <motion.div
                key={index}
                className="stat-item"
                variants={fadeUp}
                transition={{ duration: 0.6 }}
              >
                <div className="stat-number">{stat}</div>
                <div className="stat-label">
                  {
                    [
                      "Vehicles Shared",
                      "Countries",
                      "User Rating",
                      "Customer Satisfaction",
                    ][index]
                  }
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Mission */}
      <section className="mission-section">
        <div className="container">
          <motion.div
            className="mission-content"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
            transition={{ duration: 0.7 }}
          >
            <h2>Our Vision</h2>
            <p className="mission-statement">
              To create a world where every car serves multiple journeys,
              reducing congestion and emissions.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Team Section */}
      <section className="team-section">
        <div className="container">
          <motion.div
            className="section-header"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={fadeUp}
          >
            <div className="section-label">LEADERSHIP</div>
            <h2>Meet Our Visionaries</h2>
            <p className="section-subtitle">
              Driving innovation forward with passion
            </p>
          </motion.div>

          <motion.div
            className="team-grid"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
          >
            {[
              {
                name: "Muhammad Saad Zubair",
                role: "Chief Executive Officer",
                img: "/images/team1.jpeg",
                bio: "Pioneering the future of shared mobility",
              },
              {
                name: "Affan Itrat",
                role: "Chief Operations Officer",
                img: "/images/team2.jpeg",
                bio: "Optimizing experiences across continents",
              },
              {
                name: "Shehroz Awan",
                role: "Chief Technology Officer",
                img: "/images/team3.jpeg",
                bio: "Architecting the platform's innovation",
              },
            ].map((member, index) => (
              <motion.div
                key={index}
                className="team-card"
                variants={fadeUp}
                whileHover={{ y: -12 }}
              >
                <img
                  src={member.img}
                  alt={member.name}
                  className="team-image"
                />
                <h3>{member.name}</h3>
                <div className="team-role">{member.role}</div>
                <p className="team-bio">{member.bio}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Values */}
      <section className="values-section">
        <div className="container">
          <motion.div
            className="values-grid"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={stagger}
          >
            {[
              { icon: "♻️", title: "Sustainability" },
              { icon: "🤝", title: "Community" },
              { icon: "💡", title: "Innovation" },
              { icon: "⭐", title: "Excellence" },
            ].map((value, index) => (
              <motion.div
                key={index}
                className="value-card"
                variants={fadeUp}
                whileHover={{ scale: 1.05 }}
              >
                <div className="value-icon">{value.icon}</div>
                <h3>{value.title}</h3>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default About;
