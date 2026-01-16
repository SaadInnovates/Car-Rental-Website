import {
  searchCars,
  getAllCars,
  getLuxuryCars,
  getCarById,
  getCarImagesByCarId,
  getCarsByCity,
  getCarsByBrand,
  getCarsByType,
  getCarWithDetails,
} from "../models/carModel.js";
import { getReviewsByCarId } from "../models/reviewModel.js";

import { getUnavailableDates as getUnavailableDatesModel } from "../models/carModel.js";

// Search Cars

const browseCars = async (req, res) => {
  try {
    const filters = req.query || {};
    const cars = await searchCars(filters);

    // Fetch images for each car
    const carsWithImages = await Promise.all(
      cars.map(async (car) => {
        const images = await getCarImagesByCarId(car.id);
        return { ...car, images };
      })
    );

    res.json(carsWithImages);
  } catch (err) {
    console.error("Error browsing cars:", err.message);
    res.status(500).json({ message: err.message });
  }
};

//fetching all cars
const getAllCarsController = async (req, res) => {
  try {
    const cars = await getAllCars();
    res.json(cars);
  } catch (err) {
    console.error("Error fetching all cars:", err.message);
    res.status(500).json({ message: err.message });
  }
};

//fetching the luxury cars

const luxuryCars = async (req, res) => {
  try {
    const cars = await getLuxuryCars();
    res.json(cars);
  } catch (err) {
    console.error("Error fetching luxury cars:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// getting the car details by ID
const carDetails = async (req, res) => {
  try {
    const car = await getCarWithDetails(req.params.id);
    if (!car) {
      return res.status(404).json({ message: "Car not found" });
    }
    res.json(car);
  } catch (err) {
    console.error("Error fetching car details:", err);
    res.status(500).json({ message: err.message });
  }
};

// getting unavailable dates for the car so user can efficiently search
const getUnavailableDatesController = async (req, res) => {
  try {
    const dates = await getUnavailableDatesModel(req.params.id);
    res.json(dates);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get cars by city
const carsByCity = async (req, res) => {
  try {
    const { city } = req.params;
    const cars = await getCarsByCity(city);
    res.json(cars);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get cars by brand
const carsByBrand = async (req, res) => {
  try {
    const { brand } = req.params;
    const cars = await getCarsByBrand(brand);
    res.json(cars);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Get cars by type
const carsByType = async (req, res) => {
  try {
    const { type } = req.params;
    const cars = await getCarsByType(type);
    res.json(cars);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export {
  browseCars,
  carDetails,
  getAllCarsController,
  luxuryCars,
  carsByCity,
  carsByBrand,
  carsByType,
  getUnavailableDatesController,
};
