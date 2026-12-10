// App-wide configuration.
// By default the API is reached on this site's own origin (/api/v1): on Vercel it is the `api` service
// in the same project (root vercel.json), and in development Vite forwards /api (vite.config.js). Same-origin is what lets the
// session live in a secure httpOnly cookie. Set VITE_API_URL only if the API is on a same-site
// domain of its own (e.g. https://api.example.com next to https://example.com).
const API_ORIGIN = (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const API_URL = `${API_ORIGIN}/api/v1`;

// Largest photo accepted from the device. Photos are shrunk in the browser before upload
// (utils/shrinkImage.js), so this is far above what is actually sent.
export const MAX_PHOTO_MB = 25;

// Static fallbacks served from Client/public.
export const DEFAULT_CAR_IMAGE = "/images/default-car.jfif";
export const DEFAULT_AVATAR = "/images/default-avatar.svg";

/** The API returns absolute image URLs (Cloudinary). Falls back when there is none. */
export const imageOr = (url, fallback = DEFAULT_CAR_IMAGE) => url || fallback;

/** Use as onError on <img> to swap a broken image for a fallback exactly once. */
export const fallbackImage = (fallback = DEFAULT_CAR_IMAGE) => (e) => {
  if (e.currentTarget.dataset.fallback) return;
  e.currentTarget.dataset.fallback = "1";
  e.currentTarget.src = fallback;
};
