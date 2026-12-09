import { describe, expect, it } from "vitest";
import { api, lastMailTokenFor, signUp } from "./helpers.js";

const register = (body) => api().post("/api/v1/auth/register").send(body);

describe("auth", () => {
  it("registers, blocks login until verified, then logs in", async () => {
    const body = { name: "Ayesha", email: "Ayesha@Test.local", password: "long-enough-pw" };
    const res = await register(body).expect(201);
    expect(res.body.data.user).toMatchObject({ email: "ayesha@test.local", role: "user", is_verified: false });
    expect(res.body.data.user.password_hash).toBeUndefined();

    const early = await api().post("/api/v1/auth/login").send(body).expect(403);
    expect(early.body.error.code).toBe("EMAIL_NOT_VERIFIED");

    const token = await lastMailTokenFor("ayesha@test.local");
    await api().post("/api/v1/auth/verify-email").send({ token }).expect(200);
    // single use
    await api().post("/api/v1/auth/verify-email").send({ token }).expect(400);

    const login = await api().post("/api/v1/auth/login").send(body).expect(200);
    // The session is an httpOnly cookie; the token never appears in the body.
    expect(login.body.data.token).toBeUndefined();
    const cookie = [login.headers["set-cookie"]].flat().find((c) => c.startsWith("ai_session="));
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("rejects duplicate emails and weak input with field details", async () => {
    await register({ name: "A", email: "bad", password: "short" })
      .expect(400)
      .expect((r) => {
        expect(r.body.error.code).toBe("VALIDATION_ERROR");
        expect(r.body.error.details.map((d) => d.field)).toEqual(
          expect.arrayContaining(["body.name", "body.email", "body.password"])
        );
      });
    await register({ name: "Bilal", email: "b@test.local", password: "long-enough-pw" }).expect(201);
    await register({ name: "Bilal", email: "B@test.local", password: "long-enough-pw" }).expect(409);
  });

  it("gives the same answer for wrong password and unknown email", async () => {
    await signUp("Cara");
    const wrong = await api().post("/api/v1/auth/login").send({ email: "cara@test.local", password: "nope-nope-nope" });
    const unknown = await api().post("/api/v1/auth/login").send({ email: "who@test.local", password: "nope-nope-nope" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
  });

  it("does not reveal whether an email exists on forgot-password", async () => {
    await signUp("Dana");
    const a = await api().post("/api/v1/auth/forgot-password").send({ email: "dana@test.local" }).expect(200);
    const b = await api().post("/api/v1/auth/forgot-password").send({ email: "nobody@test.local" }).expect(200);
    expect(a.body).toEqual(b.body);
  });

  it("resets the password once and signs out existing sessions", async () => {
    const dana = await signUp("Dana");
    await api().post("/api/v1/auth/forgot-password").send({ email: dana.email }).expect(200);
    const token = await lastMailTokenFor(dana.email);

    await api().post("/api/v1/auth/reset-password").send({ token, password: "brand-new-password" }).expect(200);
    await api().post("/api/v1/auth/reset-password").send({ token, password: "another-password" }).expect(400);

    // old session revoked
    await api().get("/api/v1/me").set("Authorization", dana.auth).expect(401);
    await api().post("/api/v1/auth/login").send({ email: dana.email, password: "brand-new-password" }).expect(200);
  });

  it("does not accept a verification token as a reset token", async () => {
    await register({ name: "Eve", email: "eve@test.local", password: "long-enough-pw" }).expect(201);
    const verifyToken = await lastMailTokenFor("eve@test.local");
    await api().post("/api/v1/auth/reset-password").send({ token: verifyToken, password: "hijacked-password" }).expect(400);
  });

  it("rejects missing, malformed and forged tokens", async () => {
    await api().get("/api/v1/me").expect(401);
    await api().get("/api/v1/me").set("Authorization", "Bearer nope").expect(401);
    const forged =
      "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIiwicm9sZSI6ImFkbWluIiwidHYiOjB9.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
    await api().get("/api/v1/me").set("Authorization", `Bearer ${forged}`).expect(401);
  });
});
