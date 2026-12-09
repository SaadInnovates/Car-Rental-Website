import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { imageUpload } from "../../middleware/upload.js";
import { usersSchemas as s } from "./users.schemas.js";
import { bookingsSchemas } from "../bookings/bookings.schemas.js";
import { meController as c } from "./me.controller.js";

const router = Router();
router.use(authenticate);

router.get("/", c.get);
router.patch("/", validate(s.updateMe), c.update);
router.delete("/", validate(s.deleteMe), c.remove);
router.put("/avatar", ...imageUpload("avatar"), c.setAvatar);
router.delete("/avatar", c.removeAvatar);
router.post("/become-host", c.becomeHost);
router.get("/bookings", validate(bookingsSchemas.list), c.bookings);
router.get("/tickets", validate(s.myList), c.tickets);

export default router;
