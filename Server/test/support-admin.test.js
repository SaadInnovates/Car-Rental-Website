import { describe, expect, it } from "vitest";
import { sentMail } from "../src/lib/mailer.js";
import { api, signUp } from "./helpers.js";

const newTicket = (who, body = { subject: "Car was dirty", message: "The interior was not cleaned before pickup." }) =>
  api().post("/api/v1/support/tickets").set("Authorization", who.auth).send(body);

describe("support tickets", () => {
  it("are private to their owner and admins (audit: public ticket endpoints)", async () => {
    const ali = await signUp("Ali");
    const sara = await signUp("Sara");
    const admin = await signUp("Admin", { role: "admin" });
    const t = (await newTicket(ali).expect(201)).body.data;

    await api().get(`/api/v1/support/tickets/${t.id}`).expect(401);
    await api().get(`/api/v1/support/tickets/${t.id}`).set("Authorization", sara.auth).expect(404);
    await api().post(`/api/v1/support/tickets/${t.id}/replies`).set("Authorization", sara.auth).send({ message: "hi" }).expect(404);

    await api()
      .post(`/api/v1/support/tickets/${t.id}/replies`)
      .set("Authorization", admin.auth)
      .send({ message: "Sorry! <b>refund</b> on the way" })
      .expect(201);

    const got = await api().get(`/api/v1/support/tickets/${t.id}`).set("Authorization", ali.auth).expect(200);
    expect(got.body.data.status).toBe("in_progress");
    expect(got.body.data.replies).toEqual([expect.objectContaining({ is_staff: true, author_name: "Admin" })]);
  });

  it("escapes user text in notification emails", async () => {
    const ali = await signUp("Ali");
    await newTicket(ali, { subject: "<img src=x onerror=alert(1)>", message: "<script>steal()</script> please help" }).expect(201);
    await new Promise((r) => setTimeout(r, 20));
    const mail = sentMail.find((m) => m.to === "support@test.local");
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).not.toContain("<img src=x");
    expect(mail.html).toContain("&lt;script&gt;");
  });
});

describe("admin", () => {
  it("is admin-only", async () => {
    const host = await signUp("Host", { role: "host" });
    for (const path of ["/stats", "/users", "/cars", "/bookings", "/tickets"]) {
      await api().get(`/api/v1/admin${path}`).set("Authorization", host.auth).expect(403);
    }
  });

  it("changes roles, which signs the user out, but never their own", async () => {
    const admin = await signUp("Admin", { role: "admin" });
    const u = await signUp("Usman");

    await api().patch(`/api/v1/admin/users/${admin.user.id}`).set("Authorization", admin.auth).send({ role: "user" }).expect(403);
    await api().patch(`/api/v1/admin/users/${u.user.id}`).set("Authorization", admin.auth).send({ role: "host" }).expect(200);
    await api().get("/api/v1/me").set("Authorization", u.auth).expect(401);

    const list = await api().get("/api/v1/admin/users?role=host").set("Authorization", admin.auth).expect(200);
    expect(list.body.data.map((x) => x.email)).toEqual([u.email]);

    const stats = await api().get("/api/v1/admin/stats").set("Authorization", admin.auth).expect(200);
    expect(stats.body.data.users).toMatchObject({ total: 2, hosts: 1, admins: 1 });
  });
});

describe("errors", () => {
  it("uses one error shape and hides internals", async () => {
    const res = await api().get("/api/v1/nope").expect(404);
    expect(res.body).toEqual({ error: { code: "ROUTE_NOT_FOUND", message: expect.any(String) } });

    const bad = await api().post("/api/v1/auth/login").set("Content-Type", "application/json").send("{oops").expect(400);
    expect(bad.body.error.code).toBe("INVALID_JSON");
  });

  it("reports health", async () => {
    await api().get("/api/v1/health").expect(200, { status: "ok", db: "ok" });
  });
});
