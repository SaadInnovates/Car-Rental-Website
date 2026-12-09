import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { carsSchemas as s } from "./cars.schemas.js";
import { reviewsSchemas } from "../reviews/reviews.schemas.js";
import { carsController as c } from "./cars.controller.js";

const router = Router();

router.get("/", validate(s.search), c.search);
router.get("/filters", c.filters);
router.get("/:id", validate(s.byId), c.details);
router.get("/:id/availability", validate(s.byId), c.availability);
router.get("/:id/reviews", validate(reviewsSchemas.listForCar), c.reviews);
router.post("/:id/reviews", authenticate, validate(reviewsSchemas.create), c.addReview);

export default router;
