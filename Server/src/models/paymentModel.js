import pool from "../config/db.js";

// Create a payment (for a booking)
const createPayment = async (bookingId, amount, paymentMethod = "COD") => {
  const { rows } = await pool.query(
    `INSERT INTO payments(booking_id, amount, payment_method, payment_status) 
     VALUES($1,$2,$3,'paid') RETURNING *`,
    [bookingId, amount, paymentMethod]
  );
  return rows[0];
};

// Get payment by booking
const getPaymentByBookingId = async (bookingId) => {
  const { rows } = await pool.query(
    `SELECT * FROM payments WHERE booking_id=$1`,
    [bookingId]
  );
  return rows[0];
};

export { createPayment, getPaymentByBookingId };
