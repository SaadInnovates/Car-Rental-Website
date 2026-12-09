// One function per API endpoint. Components import from here and never call axios/fetch directly.
import { http, one, page } from "./client";
import { shrinkImage } from "../utils/shrinkImage";

const form = (field, file) => {
  const fd = new FormData();
  fd.append(field, file);
  return fd;
};

export const configApi = {
  get: () => one(http.get("/config")), // → { card_payments, currency }
};

export const authApi = {
  register: (body) => one(http.post("/auth/register", body)),
  // login and verifyEmail set the httpOnly session cookie and return { user }; logout clears it.
  login: (body) => one(http.post("/auth/login", body)),
  verifyEmail: (token) => one(http.post("/auth/verify-email", { token })),
  logout: () => http.post("/auth/logout"),
  resendVerification: (email) => one(http.post("/auth/resend-verification", { email })),
  forgotPassword: (email) => one(http.post("/auth/forgot-password", { email })),
  resetPassword: (token, password) => one(http.post("/auth/reset-password", { token, password })),
  logoutAll: () => http.post("/auth/logout-all"),
};

export const meApi = {
  get: () => one(http.get("/me")),
  update: (body) => one(http.patch("/me", body)),
  remove: (password) => http.delete("/me", { data: { password } }),
  setAvatar: async (file) => one(http.put("/me/avatar", form("avatar", await shrinkImage(file, 1024)))),
  removeAvatar: () => one(http.delete("/me/avatar")),
  becomeHost: () => one(http.post("/me/become-host")), // → { user }; the session cookie is refreshed
  bookings: (params) => page(http.get("/me/bookings", { params })),
  tickets: (params) => page(http.get("/me/tickets", { params })),
};

export const carsApi = {
  search: (params) => page(http.get("/cars", { params })),
  filters: () => one(http.get("/cars/filters")),
  get: (id) => one(http.get(`/cars/${id}`)),
  availability: (id) => one(http.get(`/cars/${id}/availability`)), // → { blocked_dates, booked_ranges }
  reviews: (id, params) => page(http.get(`/cars/${id}/reviews`, { params })),
  addReview: (id, body) => one(http.post(`/cars/${id}/reviews`, body)),
};

export const reviewsApi = {
  update: (id, body) => one(http.patch(`/reviews/${id}`, body)),
  remove: (id) => http.delete(`/reviews/${id}`),
};

export const hostApi = {
  dashboard: () => one(http.get("/host/dashboard")),
  cars: (params) => page(http.get("/host/cars", { params })),
  createCar: (body) => one(http.post("/host/cars", body)),
  getCar: (id) => one(http.get(`/host/cars/${id}`)),
  updateCar: (id, body) => one(http.patch(`/host/cars/${id}`, body)),
  deleteCar: (id) => http.delete(`/host/cars/${id}`),
  addImage: async (id, file) => one(http.post(`/host/cars/${id}/images`, form("image", await shrinkImage(file)))),
  deleteImage: (id, imageId) => http.delete(`/host/cars/${id}/images/${imageId}`),
  blockedDates: (id) => one(http.get(`/host/cars/${id}/blocked-dates`)),
  blockDates: (id, start_date, end_date) => one(http.post(`/host/cars/${id}/blocked-dates`, { start_date, end_date })),
  unblockDate: (id, date) => one(http.delete(`/host/cars/${id}/blocked-dates/${date}`)),
  bookings: (params) => page(http.get("/host/bookings", { params })),
  bookingAction: (id, action) => one(http.post(`/host/bookings/${id}/${action}`)), // approve | reject | complete
};

export const bookingsApi = {
  create: (body) => one(http.post("/bookings", body)),
  get: (id) => one(http.get(`/bookings/${id}`)),
  cancel: (id) => one(http.post(`/bookings/${id}/cancel`)),
  pay: (id, method) => one(http.post(`/bookings/${id}/payments`, { method })), // card → { payment, checkout_url }
  /** Downloads the invoice PDF and saves it in the browser. */
  async downloadInvoice(id) {
    const res = await http.get(`/bookings/${id}/invoice`, { responseType: "blob" });
    const url = URL.createObjectURL(res.data);
    const a = Object.assign(document.createElement("a"), { href: url, download: `invoice-${id}.pdf` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

export const supportApi = {
  create: (body) => one(http.post("/support/tickets", body)),
  get: (id) => one(http.get(`/support/tickets/${id}`)),
  reply: (id, message) => one(http.post(`/support/tickets/${id}/replies`, { message })),
  close: (id) => one(http.post(`/support/tickets/${id}/close`)),
};

export const adminApi = {
  stats: () => one(http.get("/admin/stats")),
  users: (params) => page(http.get("/admin/users", { params })),
  setRole: (id, role) => one(http.patch(`/admin/users/${id}`, { role })),
  deleteUser: (id) => http.delete(`/admin/users/${id}`),
  cars: (params) => page(http.get("/admin/cars", { params })),
  deleteCar: (id) => http.delete(`/admin/cars/${id}`),
  bookings: (params) => page(http.get("/admin/bookings", { params })),
  cancelBooking: (id) => one(http.post(`/admin/bookings/${id}/cancel`)),
  tickets: (params) => page(http.get("/admin/tickets", { params })),
};
