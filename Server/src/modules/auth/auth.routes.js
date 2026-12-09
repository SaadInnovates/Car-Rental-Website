import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { accountLimiter, authLimiter } from "../../middleware/rateLimit.js";
import { authSchemas as s } from "./auth.schemas.js";
import { authController as c } from "./auth.controller.js";

const router = Router();

router.post("/register", authLimiter, validate(s.register), c.register);
router.post("/login", authLimiter, accountLimiter, validate(s.login), c.login);
router.post("/verify-email", authLimiter, validate(s.verifyEmail), c.verifyEmail);
router.post("/resend-verification", authLimiter, accountLimiter, validate(s.email), c.resendVerification);
router.post("/forgot-password", authLimiter, accountLimiter, validate(s.email), c.forgotPassword);
router.post("/reset-password", authLimiter, validate(s.resetPassword), c.resetPassword);
router.post("/logout", c.logout);
router.post("/logout-all", authenticate, c.logoutAll);

export default router;
