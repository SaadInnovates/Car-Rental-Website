import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { supportSchemas as s } from "./support.schemas.js";
import { supportController as c } from "./support.controller.js";

const router = Router();
router.use(authenticate);

router.post("/tickets", validate(s.create), c.create);
router.get("/tickets/:id", validate(s.byId), c.get);
router.post("/tickets/:id/replies", validate(s.reply), c.reply);
router.post("/tickets/:id/close", validate(s.byId), c.close);

export default router;
