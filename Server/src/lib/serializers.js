// Shape DB rows into API responses. Keeps storage keys and secrets out of JSON.
import { storage } from "./storage.js";

export function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    is_verified: u.is_verified,
    phone: u.phone ?? null,
    profile_image: storage.publicUrl(u.avatar_key),
    created_at: u.created_at,
  };
}

export function carImage(img) {
  return {
    id: img.id,
    car_id: img.car_id,
    image_url: storage.publicUrl(img.storage_key),
    thumb_url: storage.publicUrl(img.thumb_key ?? img.storage_key),
    position: img.position,
  };
}

/** Car row (+ optional aggregate columns) → API car. */
export function carSummary(row) {
  const { cover_key, rating, review_count, total_trips, ...car } = row;
  return {
    ...car,
    rating: rating === undefined ? undefined : Number(rating),
    review_count: review_count === undefined ? undefined : Number(review_count),
    total_trips: total_trips === undefined ? undefined : Number(total_trips),
    image_url: cover_key === undefined ? undefined : storage.publicUrl(cover_key),
  };
}
