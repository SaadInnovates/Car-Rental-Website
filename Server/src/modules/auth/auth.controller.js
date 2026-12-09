import { authService } from "./auth.service.js";
import { endSession, startSession } from "../../lib/session.js";

const GENERIC_SENT = "If an account matches that email, we've sent a message to it.";

export const authController = {
  async register(req, res) {
    const user = await authService.register(req.valid.body);
    res.status(201).json({ data: { user, message: "Account created. Check your email to verify it." } });
  },

  // Signing in sets the httpOnly session cookie; the token itself is never exposed to page scripts.
  async login(req, res) {
    const { token, user } = await authService.login(req.valid.body);
    startSession(res, token);
    res.json({ data: { user } });
  },

  async verifyEmail(req, res) {
    const { token, user } = await authService.verifyEmail(req.valid.body);
    startSession(res, token);
    res.json({ data: { user } });
  },

  async logout(_req, res) {
    endSession(res);
    res.status(204).end();
  },

  async resendVerification(req, res) {
    await authService.resendVerification(req.valid.body);
    res.json({ data: { message: GENERIC_SENT } });
  },

  async forgotPassword(req, res) {
    await authService.forgotPassword(req.valid.body);
    res.json({ data: { message: GENERIC_SENT } });
  },

  async resetPassword(req, res) {
    await authService.resetPassword(req.valid.body);
    res.json({ data: { message: "Password updated. You can now sign in." } });
  },

  async logoutAll(req, res) {
    await authService.logoutAll(req.user.id);
    endSession(res);
    res.status(204).end();
  },
};
