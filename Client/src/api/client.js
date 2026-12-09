import axios from "axios";
import { API_URL } from "../config";

export const TOKEN_KEY = "token";
export const LOGOUT_EVENT = "auth:logout";

/** Error thrown by every API call: message is safe to show to users. */
export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const http = axios.create({ baseURL: API_URL, timeout: 20000 });

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (!err.response) {
      throw new ApiError({ status: 0, code: "NETWORK_ERROR", message: "Can't reach the server. Check your connection." });
    }
    const { status, data, config } = err.response;
    // Blob requests (PDF downloads) return JSON errors as a Blob.
    const body = data instanceof Blob ? JSON.parse((await data.text()) || "{}") : data;
    const e = body?.error ?? {};

    // A rejected session ends it everywhere in the app.
    if (status === 401 && config.headers?.Authorization) window.dispatchEvent(new Event(LOGOUT_EVENT));

    throw new ApiError({
      status,
      code: e.code ?? "HTTP_ERROR",
      message: e.message ?? "Something went wrong. Please try again.",
      details: e.details,
    });
  }
);

/** `{ data }` responses → data. */
export const one = (promise) => promise.then((r) => r.data.data);
/** Paginated `{ data, meta }` responses → { data, meta }. */
export const page = (promise) => promise.then((r) => r.data);
