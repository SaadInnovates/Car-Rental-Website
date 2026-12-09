import request from "supertest";
import { createApp } from "../src/app.js";
import { pool } from "../src/db/client.js";
import { sentMail } from "../src/lib/mailer.js";

export const app = createApp();
export const api = () => request(app);

// sendMailInBackground is async; give it a tick to land in sentMail.
const flush = () => new Promise((r) => setTimeout(r, 20));

export async function lastMailTokenFor(email) {
  await flush();
  const mail = [...sentMail].reverse().find((m) => m.to === email);
  return mail?.text.match(/token=([\w-]+)/)?.[1];
}

/** The session token from a response's Set-Cookie header. */
export function sessionFrom(res) {
  const cookie = [res.headers["set-cookie"] ?? []].flat().find((c) => c.startsWith("ai_session="));
  return cookie?.split(";")[0].slice("ai_session=".length);
}

/**
 * Registers, verifies and logs in. Returns { token, user, auth, cookie }: `auth` sends the session
 * as a Bearer header, `cookie` as the browser would.
 */
export async function signUp(name, { role } = {}) {
  const email = `${name.toLowerCase()}@test.local`;
  const password = "correct-horse-battery";
  await api().post("/api/v1/auth/register").send({ name, email, password }).expect(201);
  const verifyToken = await lastMailTokenFor(email);
  await api().post("/api/v1/auth/verify-email").send({ token: verifyToken }).expect(200);
  if (role) await pool.query("update users set role = $1 where email = $2", [role, email]);
  const res = await api().post("/api/v1/auth/login").send({ email, password }).expect(200);
  const token = sessionFrom(res);
  return { ...res.body.data, token, email, password, auth: `Bearer ${token}`, cookie: `ai_session=${token}` };
}

export const carInput = (over = {}) => ({
  brand: "Toyota",
  model: "Corolla",
  year: 2021,
  car_type: "Sedan",
  city: "Lahore",
  price_per_day: 49.99,
  seats: 5,
  transmission: "Automatic",
  fuel_type: "Petrol",
  ...over,
});

export async function createCar(host, over) {
  const res = await api().post("/api/v1/host/cars").set("Authorization", host.auth).send(carInput(over)).expect(201);
  return res.body.data;
}

/** YYYY-MM-DD, n days from today (UTC). */
export const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

// Smallest valid PNG (1×1).
export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

export const book = (who, car, start, end) =>
  api().post("/api/v1/bookings").set("Authorization", who.auth).send({ car_id: car.id, start_date: start, end_date: end });

export const act = (host, booking, action) =>
  api().post(`/api/v1/host/bookings/${booking.id}/${action}`).set("Authorization", host.auth);
