import pool from "../config/db.js";

// Check car availability
const isCarAvailable = async (carId, startDate, endDate) => {
  const query = `
    SELECT COUNT(*) FROM car_unavailable_dates
    WHERE car_id = $1 AND unavailable_date BETWEEN $2 AND $3
  `;
  const { rows } = await pool.query(query, [carId, startDate, endDate]);
  return rows[0].count == 0;
};

// Create a booking
const createBooking = async (
  userId,
  carId,
  startDate,
  endDate,
  pricePerDay
) => {
  const totalDays =
    (new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24) + 1;
  const totalPrice = totalDays * pricePerDay;

  const { rows } = await pool.query(
    `INSERT INTO bookings(user_id, car_id, start_date, end_date, total_price)
     VALUES($1,$2,$3,$4,$5) RETURNING *`,
    [userId, carId, startDate, endDate, totalPrice]
  );
  return rows[0];
};

// Get bookings for a user
const getBookingsByUserId = async (userId) => {
  const { rows } = await pool.query(
    `SELECT 
      b.*,
      c.brand, c.model, c.year, c.car_type, c.city, c.price_per_day,
      ci.image_url,
      u.name as user_name, u.email as user_email
    FROM bookings b
    JOIN cars c ON b.car_id = c.id
    LEFT JOIN car_images ci ON c.id = ci.car_id
    JOIN users u ON b.user_id = u.id
    WHERE b.user_id = $1
    ORDER BY b.created_at DESC`,
    [userId]
  );
  return rows;
};

// Cancel booking
const cancelBooking = async (bookingId, userId) => {
  const { rows } = await pool.query(
    `UPDATE bookings SET status='cancelled' WHERE id=$1 AND user_id=$2 RETURNING *`,
    [bookingId, userId]
  );
  return rows[0];
};

export { isCarAvailable, createBooking, getBookingsByUserId, cancelBooking };
