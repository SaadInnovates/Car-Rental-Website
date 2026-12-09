import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate, authorize } from "../../middleware/auth.js";
import { imageUpload } from "../../middleware/upload.js";
import { carsSchemas as cs } from "../cars/cars.schemas.js";
import { bookingsSchemas as bs } from "../bookings/bookings.schemas.js";
import { hostController as c } from "./host.controller.js";

const router = Router();
router.use(authenticate, authorize("host"));

router.get("/dashboard", c.dashboard);

router.get("/cars", validate(cs.manageList), c.listCars);
router.post("/cars", validate(cs.create), c.createCar);
router.get("/cars/:id", validate(cs.byId), c.getCar);
router.patch("/cars/:id", validate(cs.update), c.updateCar);
router.delete("/cars/:id", validate(cs.byId), c.deleteCar);

router.post("/cars/:id/images", validate(cs.byId), ...imageUpload("image"), c.addImage);
router.delete("/cars/:id/images/:imageId", validate(cs.image), c.deleteImage);

router.get("/cars/:id/blocked-dates", validate(cs.byId), c.blockedDates);
router.post("/cars/:id/blocked-dates", validate(cs.blockDates), c.blockDates);
router.delete("/cars/:id/blocked-dates/:date", validate(cs.unblockDate), c.unblockDate);

router.get("/bookings", validate(bs.list), c.listBookings);
router.post("/bookings/:id/approve", validate(bs.byId), c.approve);
router.post("/bookings/:id/reject", validate(bs.byId), c.reject);
router.post("/bookings/:id/complete", validate(bs.byId), c.complete);

export default router;
