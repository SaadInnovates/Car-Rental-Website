import { DEFAULT_AVATAR, fallbackImage, imageOr } from "../config";
import "../styles/HostProfile.css";

/** Public host card. Contact details stay private; renters reach hosts through bookings. */
const HostProfile = ({ host, city }) => {
  if (!host) return null;
  const since = host.host_since ? new Date(host.host_since).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;

  return (
    <div className="host-profile">
      <div className="host-header">
        <img
          src={imageOr(host.profile_image, DEFAULT_AVATAR)}
          onError={fallbackImage(DEFAULT_AVATAR)}
          alt={host.name || "Host"}
          className="host-avatar"
        />
        <div>
          <h3>{host.name}</h3>
          {city && <p className="host-location">📍 {city}</p>}
          {since && <div className="host-stats">Hosting since {since}</div>}
        </div>
      </div>
    </div>
  );
};

export default HostProfile;
