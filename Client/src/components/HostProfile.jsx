import React from "react";
import "../styles/HostProfile.css";

const HostProfile = ({ host }) => {
  if (!host) return null;

  console.log("Rendering HostProfile with host data:", host);
  console.log(host.avator);

  return (
    <div className="host-profile">
      <div className="host-header">
        <img
          src={host.avatar || "http://localhost:5000/images/default-avator.png"}
          alt={host.host_name || "Host"}
          className="host-avatar"
        />
        <div>
          {host.host_name && <h3>{host.host_name}</h3>}
          {host.host_location && (
            <p className="host-location">
              Host Location 📍: {host.host_location}
            </p>
          )}

          {host.response_time && (
            <div className="host-stats">
              {" "}
              {host.response_time && (
                <span>Response Time: {host.response_time}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {host.host_bio && (
        <div className="host-bio">
          <h4>About the host</h4>
          <p>{host.host_bio}</p>
        </div>
      )}

      {(host.email_verified || host.identity_verified) && (
        <div className="host-verifications">
          <h4>Verifications</h4>
          <ul>
            {host.email_verified && <li>Email verified!</li>}
            {host.identity_verified && <li>Identity verified!</li>}
          </ul>
          <h4>Contact</h4>
          {host.host_email && <div>Email: {host.host_email}</div>}
          {host.host_phone && <div>Phone: {host.host_phone}</div>}
        </div>
      )}
    </div>
  );
};

export default HostProfile;
