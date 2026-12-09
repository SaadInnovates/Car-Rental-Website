import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate, authorize } from "../../middleware/auth.js";
import { usersSchemas as us } from "../users/users.schemas.js";
import { carsSchemas as cs } from "../cars/cars.schemas.js";
import { bookingsSchemas as bs } from "../bookings/bookings.schemas.js";
import { supportSchemas as ss } from "../support/support.schemas.js";
import { adminController as c } from "./admin.controller.js";

const router = Router();
router.use(authenticate, authorize("admin"));

router.get("/stats", c.stats);

router.get("/users", validate(us.adminList), c.listUsers);
router.patch("/users/:id", validate(us.adminUpdate), c.updateUser);
router.delete("/users/:id", validate(us.byId), c.deleteUser);

router.get("/cars", validate(cs.manageList), c.listCars);
router.delete("/cars/:id", validate(cs.byId), c.deleteCar);

router.get("/bookings", validate(bs.list), c.listBookings);
router.post("/bookings/:id/cancel", validate(bs.byId), c.cancelBooking);

router.get("/tickets", validate(ss.adminList), c.listTickets);

export default router;
