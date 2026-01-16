import pool from "../config/db.js";

const AdminModel = {
  /* =========================
     5.1 DASHBOARD
  ========================== */
  getDashboardStats: async () => {
    const users = await pool.query("SELECT COUNT(*) FROM users");
    const cars = await pool.query("SELECT COUNT(*) FROM cars");
    const bookings = await pool.query("SELECT COUNT(*) FROM bookings");

    return {
      totalUsers: parseInt(users.rows[0].count),
      totalCars: parseInt(cars.rows[0].count),
      totalBookings: parseInt(bookings.rows[0].count),
    };
  },

  /* =========================
     5.2 USER MANAGEMENT
  ========================== */
  getAllUsers: async () => {
    const result = await pool.query(
      "SELECT id, name, email, role, created_at,profile_image FROM users ORDER BY created_at DESC"
    );
    return result.rows;
  },

  updateUserRole: async (userId, role) => {
    // 1. Get user info first
    const userResult = await pool.query(
      "SELECT id, name FROM users WHERE id = $1",
      [userId]
    );

    if (userResult.rowCount === 0) {
      throw new Error("User not found");
    }

    const user = userResult.rows[0];

    // 2. Block super user
    if (user.name === "System Support") {
      throw new Error("You are not allowed to modify the super user");
    }

    // 3. Update role if allowed
    const result = await pool.query(
      "UPDATE users SET role = $1 WHERE id = $2 RETURNING id, role",
      [role, userId]
    );

    return result.rows[0];
  },

  deleteUser: async (userId) => {
    // Check if user exists
    const userResult = await pool.query(
      "SELECT id, name FROM users WHERE id = $1",
      [userId]
    );

    if (userResult.rowCount === 0) {
      throw new Error("User not found");
    }

    const user = userResult.rows[0];

    // Prevent deleting super user
    if (user.name === "System Support") {
      throw new Error("You are not allowed to delete the super user");
    }

    // Delete user
    await pool.query("DELETE FROM users WHERE id = $1", [userId]);

    return { message: "User deleted successfully" };
  },

  /* =========================
     5.3 CAR LISTINGS
  ========================== */

  getAllCars: async () => {
    const { rows } = await pool.query(`
    SELECT
      c.*,
      ci.image_url
    FROM cars c
    LEFT JOIN car_images ci
      ON ci.car_id = c.id
    ORDER BY c.created_at DESC
  `);

    return rows;
  },

  deleteCar: async (carId) => {
    await pool.query("DELETE FROM cars WHERE id = $1", [carId]);
  },

  /* =========================
     5.4 BOOKINGS
  ========================== */
  getAllBookings: async () => {
    const result = await pool.query(
      `SELECT b.*, u.name AS user_name, c.brand, c.model,
      ci.image_url AS car_image
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN cars c ON b.car_id = c.id
       LEFT JOIN car_images ci ON ci.car_id = c.id
       ORDER BY b.created_at DESC`
    );
    return result.rows;
  },

  deleteBooking: async (bookingId) => {
    const result = await pool.query(
      "DELETE FROM bookings WHERE id = $1 RETURNING *",
      [bookingId]
    );

    if (result.rowCount === 0) {
      throw new Error("Booking not found");
    }

    return { message: "Booking deleted successfully" };
  },

  cancelBooking: async (bookingId) => {
    const result = await pool.query(
      "UPDATE bookings SET status = 'cancelled' WHERE id = $1 RETURNING *",
      [bookingId]
    );
    return result.rows[0];
  },

  /* =========================
     5.5 SUPPORT TICKETS
  ========================== */
  getAllTickets: async () => {
    const result = await pool.query(
      `SELECT t.*, u.name AS user_name
     FROM support_tickets t
     LEFT JOIN users u ON t.user_id = u.id
     ORDER BY t.created_at DESC`
    );
    return result.rows;
  },

  replyToTicket: async (ticketId, adminId, reply) => {
    await pool.query(
      `INSERT INTO ticket_replies (ticket_id, admin_id, reply)
       VALUES ($1, $2, $3)`,
      [ticketId, adminId, reply]
    );

    await pool.query(
      "UPDATE support_tickets SET status = 'in_progress' WHERE id = $1",
      [ticketId]
    );
  },

  /* =========================
   5.6 FILTER SUPPORT TICKETS
========================== */
  getTicketsByStatus: async (status) => {
    const result = await pool.query(
      `SELECT t.*, u.name AS user_name
     FROM support_tickets t
     JOIN users u ON t.user_id = u.id
     WHERE t.status = $1
     ORDER BY t.created_at DESC`,
      [status]
    );

    return result.rows;
  },
};

export default AdminModel;
