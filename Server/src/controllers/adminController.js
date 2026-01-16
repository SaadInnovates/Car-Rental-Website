import AdminModel from "../models/adminModel.js";

//Basically ensuring that user is admin

const ensureAdmin = (req) => {
  if (req.user.role !== "admin") {
    throw new Error("Access denied");
  }
};

//Admin Controller

const AdminController = {
  //Dashboard Statistics
  dashboardStats: async (req, res) => {
    try {
      ensureAdmin(req);
      const stats = await AdminModel.getDashboardStats();
      res.json(stats);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //fetching all users
  getUsers: async (req, res) => {
    try {
      ensureAdmin(req);
      const users = await AdminModel.getAllUsers();
      res.json(users);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //changing a user role

  changeUserRole: async (req, res) => {
    try {
      ensureAdmin(req);
      const { userId } = req.params;
      const { role } = req.body;

      if (!["user", "host", "admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }

      const user = await AdminModel.updateUserRole(userId, role);
      res.json({ message: "Role updated", user });
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //deleting a user from database
  deleteUser: async (req, res) => {
    try {
      ensureAdmin(req);
      const { userId } = req.params;

      const result = await AdminModel.deleteUser(userId);

      res.json(result);
    } catch (err) {
      // Super user / not found / access errors
      res.status(403).json({ message: err.message });
    }
  },

  //getting all cars

  getCars: async (req, res) => {
    try {
      ensureAdmin(req);
      const cars = await AdminModel.getAllCars();
      res.json(cars);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //deleting a car
  deleteCar: async (req, res) => {
    try {
      ensureAdmin(req);
      await AdminModel.deleteCar(req.params.carId);
      res.json({ message: "Car removed successfully" });
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //getting all bookings
  getBookings: async (req, res) => {
    try {
      ensureAdmin(req);
      const bookings = await AdminModel.getAllBookings();
      res.json(bookings);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //cancel a booking
  cancelBooking: async (req, res) => {
    try {
      ensureAdmin(req);
      const booking = await AdminModel.cancelBooking(req.params.bookingId);
      res.json({ message: "Booking cancelled", booking });
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //deleting a booking
  deleteBooking: async (req, res) => {
    try {
      ensureAdmin(req);
      const { bookingId } = req.params;

      const result = await AdminModel.deleteBooking(bookingId);

      res.json(result);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  //getting all tickets for admin to display
  getTickets: async (req, res) => {
    try {
      ensureAdmin(req);
      const tickets = await AdminModel.getAllTickets();
      console.log(tickets);
      res.json(tickets);
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },

  filterTickets: async (req, res) => {
    try {
      const { status } = req.query;

      if (!status) {
        return res.status(400).json({ message: "Status is required" });
      }

      const tickets = await AdminModel.getTicketsByStatus(status);

      res.json(tickets);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Failed to filter tickets" });
    }
  },

  //admin replying to a ticket (saving in database)
  replyTicket: async (req, res) => {
    try {
      ensureAdmin(req);
      const { reply } = req.body;

      await AdminModel.replyToTicket(req.params.ticketId, req.user.id, reply);

      res.json({ message: "Reply sent successfully" });
    } catch (err) {
      res.status(403).json({ message: err.message });
    }
  },
};

export default AdminController;
