// App-wide configuration. Set VITE_API_URL in Vercel (e.g. https://autoinnovates-api.onrender.com).
const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

export const API_URL = `${API_ORIGIN}/api/v1`;

// Static fallbacks served from Client/public.
export const DEFAULT_CAR_IMAGE = "/images/default-car.jfif";
export const DEFAULT_AVATAR = "/images/default-avatar.svg";

/** The API returns absolute image URLs (Cloudflare R2). Falls back when there is none. */
export const imageOr = (url, fallback = DEFAULT_CAR_IMAGE) => url || fallback;

/** Use as onError on <img> to swap a broken image for a fallback exactly once. */
export const fallbackImage = (fallback = DEFAULT_CAR_IMAGE) => (e) => {
  if (e.currentTarget.dataset.fallback) return;
  e.currentTarget.dataset.fallback = "1";
  e.currentTarget.src = fallback;
};
