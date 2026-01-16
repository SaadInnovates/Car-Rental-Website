import path from "path";
import multer from "multer";
import fs from "fs";
import {
  getHostCars,
  getAllHostBookingRequests,
  getLifetimeEarnings,
  getMonthlyEarnings,
  createCar,
  updateCar,
  deleteCar,
  toggleCarAvailability,
  getCarById,
  updateBookingStatus,
  blockCarDates,
  getUnavailableDates,
  insertCarImage,
  getCarImagesByCarId,
  deleteCarImagesByCarId,
  getCarImageById,
  deleteCarImageById,
  unblockCarDate,
} from "../models/hostModel.js";

//using multer for image storage , capture and deletion

const carImageStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = "public/images";
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(
      null,
      `car-${req.params.id}-${Date.now()}${path.extname(file.originalname)}`
    );
  },
});

export const uploadCarImage = multer({ storage: carImageStorage });

//host dashboard

const hostDashboard = async (req, res) => {
  try {
    console.log("Host Dashboard Access by User:", req.user);
    if (req.user.role !== "host" && req.user.role !== "admin")
      return res.status(403).json({ message: "Host access only" });

    const cars = await getHostCars(req.user.id);
    const bookings = await getAllHostBookingRequests(req.user.id);
    const lifetimeEarnings = await getLifetimeEarnings(req.user.id);
    const monthlyEarnings = await getMonthlyEarnings(req.user.id);

    res.json({
      cars,
      bookings,
      earnings: lifetimeEarnings,
      monthlyEarnings,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//block dates so a car will be unavailable for the specific time period

const blockDates = async (req, res) => {
  try {
    const { start_date, end_date } = req.body;

    if (!start_date || !end_date)
      return res.status(400).json({ message: "Start and end date required" });

    await blockCarDates(req.params.id, start_date, end_date);
    res.json({ message: "Dates blocked successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//fetching all blocked dates
const getBlockedDates = async (req, res) => {
  try {
    const dates = await getUnavailableDates(req.params.id);
    res.json(dates.map((d) => d.unavailable_date));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//adding a car by a host

const addCar = async (req, res) => {
  try {
    const car = await createCar({
      ...req.body,
      host_id: req.user.id, // automatically set host
    });
    res.status(201).json(car);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const editCar = async (req, res) => {
  try {
    const car = await updateCar(req.params.id, req.user.id, req.body);
    if (!car) return res.status(404).json({ message: "Car not found" });
    res.json(car);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const pauseCar = async (req, res) => {
  try {
    const car = await toggleCarAvailability(
      req.params.id,
      req.user.id,
      req.body.is_available
    );
    if (!car) return res.status(404).json({ message: "Car not found" });
    res.json(car);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getSingleCar = async (req, res) => {
  try {
    const car = await getCarById(req.params.id, req.user.id);
    if (!car) return res.status(404).json({ message: "Car not found" });

    const images = await getCarImagesByCarId(car.id);
    res.json({ ...car, images });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const removeCar = async (req, res) => {
  try {
    const images = await getCarImagesByCarId(req.params.id);

    images.forEach((img) => {
      const filePath = path.join("public", img.image_url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    });

    await deleteCarImagesByCarId(req.params.id);
    await deleteCar(req.params.id, req.user.id);

    res.json({ message: "Car deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ================= BOOKINGS ================= */

const approveBooking = async (req, res) => {
  try {
    // Get the booking first
    const booking = await updateBookingStatus(
      req.params.id,
      req.user.id,
      "pending" // Keep it pending until availability is checked
    );

    if (!booking) return res.status(404).json({ message: "Booking not found" });

    // Get all unavailable dates for this car
    const unavailableDates = await getUnavailableDates(booking.car_id);
    const unavailableSet = new Set(
      unavailableDates.map(
        (d) => d.unavailable_date.toISOString().split("T")[0]
      )
    );

    // Generate requested booking dates
    const start = new Date(booking.start_date);
    const end = new Date(booking.end_date);
    let current = new Date(start);
    const requestedDates = [];
    while (current <= end) {
      requestedDates.push(current.toISOString().split("T")[0]);
      current.setDate(current.getDate() + 1);
    }

    // Check for overlap
    const overlap = requestedDates.some((date) => unavailableSet.has(date));
    if (overlap) {
      // Reject booking if dates overlap
      await updateBookingStatus(booking.id, req.user.id, "rejected");
      return res.status(400).json({
        message: "Cannot approve: Car already booked for these dates",
      });
    }

    // If available, approve booking and block the dates
    await updateBookingStatus(booking.id, req.user.id, "approved");
    await blockCarDates(booking.car_id, booking.start_date, booking.end_date);

    res.json({ message: "Booking approved successfully", booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const rejectBooking = async (req, res) => {
  try {
    const booking = await updateBookingStatus(
      req.params.id,
      req.user.id,
      "rejected"
    );

    if (!booking) return res.status(404).json({ message: "Booking not found" });

    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const completeBooking = async (req, res) => {
  try {
    const booking = await updateBookingStatus(
      req.params.id,
      req.user.id,
      "completed"
    );

    if (!booking) return res.status(404).json({ message: "Booking not found" });

    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getBookingRequests = async (req, res) => {
  try {
    if (req.user.role !== "host")
      return res.status(403).json({ message: "Host only" });

    const bookings = await getAllHostBookingRequests(req.user.id);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ================= EARNINGS ================= */

const getEarningsOverview = async (req, res) => {
  try {
    const total = await getLifetimeEarnings(req.user.id);
    const monthly = await getMonthlyEarnings(req.user.id);

    res.json({
      lifetime: total,
      monthly,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ================= CAR IMAGES ================= */

const addCarImage = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "No image uploaded" });

    const imagePath = `images/${req.file.filename}`;
    const image = await insertCarImage(req.params.id, imagePath);
    res.status(201).json(image);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const deleteCarImage = async (req, res) => {
  try {
    const { imageId } = req.params;

    const img = await getCarImageById(imageId);
    if (!img) return res.status(404).json({ message: "Image not found" });

    const filePath = path.join("public", img.image_url);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

    await deleteCarImageById(imageId);
    res.json({ message: "Image deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const unblockDate = async (req, res) => {
  const { id } = req.params;
  const { date } = req.body;

  try {
    await unblockCarDate(id, date);
    const dates = await getUnavailableDates(id);
    res.json(dates.map((d) => d.unavailable_date));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ================= EXPORTS ================= */

export {
  hostDashboard,
  addCar,
  editCar,
  removeCar,
  pauseCar,
  getSingleCar,
  approveBooking,
  rejectBooking,
  completeBooking,
  getBookingRequests,
  getEarningsOverview,
  addCarImage,
  deleteCarImage,
  blockDates,
  getBlockedDates,
  unblockDate,
};
