import { describe, expect, it } from "vitest";
import { pool } from "../src/db/client.js";
import { api, createCar, day, signUp } from "./helpers.js";

const book = (who, car, start, end) =>
  api().post("/api/v1/bookings").set("Authorization", who.auth).send({ car_id: car.id, start_date: start, end_date: end });
const act = (host, booking, action) =>
  api().post(`/api/v1/host/bookings/${booking.id}/${action}`).set("Authorization", host.auth);

async function setup() {
  const host = await signUp("Host", { role: "host" });
  const ali = await signUp("Ali");
  const sara = await signUp("Sara");
  const car = await createCar(host, { price_per_day: 49.99 });
  return { host, ali, sara, car };
}

describe("bookings", () => {
  it("prices a request from the car's daily rate in exact cents", async () => {
    const { ali, car } = await setup();
    const res = await book(ali, car, day(3), day(5)).expect(201);
    expect(res.body.data).toMatchObject({ days: 3, price_per_day: "49.99", total_price: "149.97", status: "pending" });
  });

  it("validates dates and ownership", async () => {
    const { host, ali, car } = await setup();
    await book(ali, car, day(-1), day(2)).expect(400);
    await book(ali, car, day(5), day(3)).expect(400);
    await book(ali, car, day(1), day(80)).expect(400);
    await book(host, car, day(1), day(2)).expect(403);
  });

  it("approving one request rejects overlapping ones and blocks the dates", async () => {
    const { host, ali, sara, car } = await setup();
    const a = (await book(ali, car, day(10), day(12)).expect(201)).body.data;
    const s = (await book(sara, car, day(12), day(14)).expect(201)).body.data;

    await act(host, a, "approve").expect(200);
    const sStatus = await pool.query("select status from bookings where id = $1", [s.id]);
    expect(sStatus.rows[0].status).toBe("rejected");

    // dates are now taken for new requests too
    await book(sara, car, day(11), day(11)).expect(409);
    // and the search hides the car for those dates
    const search = await api().get(`/api/v1/cars?startDate=${day(11)}&endDate=${day(13)}`).expect(200);
    expect(search.body.meta.total).toBe(0);
  });

  it("never double-books, even when two approvals race", async () => {
    const { host, ali, sara, car } = await setup();
    const a = (await book(ali, car, day(20), day(22)).expect(201)).body.data;
    const s = (await book(sara, car, day(21), day(23)).expect(201)).body.data;

    const results = await Promise.all([act(host, a, "approve"), act(host, s, "approve")]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);

    const { rows } = await pool.query("select count(*)::int n from bookings where status = 'approved'");
    expect(rows[0].n).toBe(1);
  });

  it("only the car's host can approve; others get 404", async () => {
    const { ali, sara, car } = await setup();
    const otherHost = await signUp("Intruder", { role: "host" });
    const a = (await book(ali, car, day(3), day(4)).expect(201)).body.data;
    await act(otherHost, a, "approve").expect(404);
    await api().get(`/api/v1/bookings/${a.id}`).set("Authorization", sara.auth).expect(404);
    await api().get(`/api/v1/bookings/${a.id}`).set("Authorization", ali.auth).expect(200);
  });

  it("runs the pay → complete flow and settles the cash payment", async () => {
    const { host, ali, car } = await setup();
    const b = (await book(ali, car, day(0), day(1)).expect(201)).body.data;

    const pay = (who) =>
      api().post(`/api/v1/bookings/${b.id}/payments`).set("Authorization", who.auth).send({ method: "cash_on_pickup" });
    await pay(ali).expect(409); // not approved yet
    await act(host, b, "approve").expect(200);
    await pay(ali).expect(201);
    await pay(ali).expect(409); // only once
    await api()
      .post(`/api/v1/bookings/${b.id}/payments`)
      .set("Authorization", ali.auth)
      .send({ method: "card" })
      .expect(400);

    await act(host, b, "complete").expect(200);
    const got = await api().get(`/api/v1/bookings/${b.id}`).set("Authorization", ali.auth).expect(200);
    expect(got.body.data).toMatchObject({ status: "completed", payment_status: "paid" });

    const pdf = await api().get(`/api/v1/bookings/${b.id}/invoice`).set("Authorization", ali.auth).expect(200);
    expect(pdf.headers["content-type"]).toBe("application/pdf");

    const dash = await api().get("/api/v1/host/dashboard").set("Authorization", host.auth).expect(200);
    expect(dash.body.data.stats).toMatchObject({ completed_trips: 1, lifetime_earnings: "99.98" });
  });

  it("lets the renter cancel before the trip and voids the payment", async () => {
    const { host, ali, sara, car } = await setup();
    const b = (await book(ali, car, day(5), day(6)).expect(201)).body.data;
    await act(host, b, "approve").expect(200);
    await api().post(`/api/v1/bookings/${b.id}/payments`).set("Authorization", ali.auth).send({ method: "cash_on_pickup" });

    await api().post(`/api/v1/bookings/${b.id}/cancel`).set("Authorization", sara.auth).expect(404);
    await api().post(`/api/v1/bookings/${b.id}/cancel`).set("Authorization", ali.auth).expect(200);
    await api().post(`/api/v1/bookings/${b.id}/cancel`).set("Authorization", ali.auth).expect(409);

    const { rows } = await pool.query("select status from payments where booking_id = $1", [b.id]);
    expect(rows[0].status).toBe("failed");
    // the dates are free again
    await book(sara, car, day(5), day(6)).expect(201);
  });
});

describe("reviews", () => {
  it("requires a completed trip and allows one review per car", async () => {
    const { host, ali, car } = await setup();
    const review = (who) =>
      api().post(`/api/v1/cars/${car.id}/reviews`).set("Authorization", who.auth).send({ rating: 5, comment: "Great" });

    await review(ali).expect(403);
    await review(host).expect(403);

    const b = (await book(ali, car, day(0), day(0)).expect(201)).body.data;
    await act(host, b, "approve").expect(200);
    await act(host, b, "complete").expect(200);

    await review(ali).expect(201);
    await review(ali).expect(409);

    const list = await api().get(`/api/v1/cars/${car.id}/reviews`).expect(200);
    expect(list.body.data[0]).toMatchObject({ rating: 5, user_name: "Ali" });
    const details = await api().get(`/api/v1/cars/${car.id}`).expect(200);
    expect(details.body.data).toMatchObject({ rating: 5, review_count: 1, total_trips: 1 });
  });
});
