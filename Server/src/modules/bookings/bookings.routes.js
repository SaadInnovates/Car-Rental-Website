import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { bookingsSchemas as s } from "./bookings.schemas.js";
import { bookingsController as c } from "./bookings.controller.js";

const router = Router();
router.use(authenticate);

router.post("/", validate(s.create), c.create);
router.get("/:id", validate(s.byId), c.get);
router.post("/:id/cancel", validate(s.byId), c.cancel);
router.post("/:id/payments", validate(s.pay), c.pay);
router.get("/:id/invoice", validate(s.byId), c.invoice);

export default router;
