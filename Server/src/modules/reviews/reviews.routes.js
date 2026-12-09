import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { reviewsSchemas as s } from "./reviews.schemas.js";
import { reviewsController as c } from "./reviews.controller.js";

// Listing and creating live under /cars/:id/reviews (cars.routes). These act on one review.
const router = Router();

router.patch("/:id", authenticate, validate(s.update), c.update);
router.delete("/:id", authenticate, validate(s.byId), c.remove);

export default router;
