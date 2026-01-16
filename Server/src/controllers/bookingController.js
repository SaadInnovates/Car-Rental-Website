import {
  createBooking,
  getBookingsByUserId,
  cancelBooking,
  isCarAvailable,
} from "../models/bookingModel.js";
import { getCarById } from "../models/carModel.js";

//booking a car by a user
const bookCar = async (req, res) => {
  try {
    const { car_id, start_date, end_date } = req.body;

    if (!car_id || !start_date || !end_date) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const car = await getCarById(car_id);
    if (!car) {
      return res.status(404).json({ message: "Car not found" });
    }

    //checking whether the user is the car host himself or not
    if (req.user.id === car.host_id) {
      return res.status(403).json({ message: "You cannot book your own car" });
    }

    //checking the availability of a car

    if (!car.is_available) {
      return res.status(400).json({ message: "Car is not available" });
    }

    console.log("car id fetched successfully");

    const available = await isCarAvailable(car_id, start_date, end_date);
    if (!available) {
      return res
        .status(400)
        .json({ message: "Car not available for selected dates" });
    }

    console.log("availability checked successsfully");
    const booking = await createBooking(
      req.user.id,
      car_id,
      start_date,
      end_date,
      car.price_per_day
    );

    console.log("booking checked successfully");

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//getting user bookings

const getUserBookings = async (req, res) => {
  try {
    const bookings = await getBookingsByUserId(req.user.id);
    return res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

//cancel bookings
const cancelBookingController = async (req, res) => {
  try {
    const booking = await cancelBooking(req.params.id, req.user.id);

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    res.json(booking);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export { bookCar, getUserBookings, cancelBookingController };
