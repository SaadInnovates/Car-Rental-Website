import express from "express";
import {
  browseCars,
  carDetails,
  getAllCarsController,
  luxuryCars,
  carsByCity,
  carsByBrand,
  carsByType,
  getUnavailableDatesController,
} from "../controllers/carController.js";

const router = express.Router();

// ================== Browse/Search Cars ==================
router.get("/", browseCars);
router.get("/all", getAllCarsController);
router.get("/luxury", luxuryCars);

// ================== Optional Filtering APIs ==================
router.get("/city/:city", carsByCity);
router.get("/brand/:brand", carsByBrand);
router.get("/type/:type", carsByType);

// ================== Get Car Details (ALWAYS LAST) ==================
router.get("/:id", carDetails);

export default router;
