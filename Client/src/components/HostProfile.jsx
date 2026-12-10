import { DEFAULT_AVATAR, fallbackImage, imageOr } from "../config";

/** Public host card. Contact details stay private; renters reach hosts through bookings. */
const HostProfile = ({ host, city }) => {
  if (!host) return null;
  const since = host.host_since
    ? new Date(host.host_since).toLocaleDateString(undefined, { month: "long", year: "numeric" })
    : null;

  return (
    <div className="tw:flex tw:items-center tw:gap-4">
      <img
        src={imageOr(host.profile_image, DEFAULT_AVATAR)}
        onError={fallbackImage(DEFAULT_AVATAR)}
        alt=""
        className="tw:size-14 tw:shrink-0 tw:rounded-full tw:bg-surface-alt tw:object-cover"
      />
      <div className="tw:min-w-0">
        <p className="tw:m-0 tw:font-semibold">{host.name}</p>
        <p className="tw:m-0 tw:text-sm tw:text-text-muted">
          {[since && `Hosting since ${since}`, city].filter(Boolean).join(" · ")}
        </p>
      </div>
    </div>
  );
};

export default HostProfile;
