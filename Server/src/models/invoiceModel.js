import pool from "../config/db.js";

// Get detailed invoice for a booking
const getBookingInvoiceById = async (bookingId, userId) => {
  const query = `
    SELECT 
      b.*,
      u.name AS user_name,
      u.email AS user_email,
      c.brand,
      c.model,
      c.year,
      c.car_type,
      c.city,
      c.price_per_day,
      ARRAY_AGG(ci.image_url) AS images,
      p.amount AS payment_amount,
      p.payment_method,
      p.payment_status,
      p.paid_at
    FROM bookings b
    JOIN users u ON b.user_id = u.id
    JOIN cars c ON b.car_id = c.id
    LEFT JOIN car_images ci ON ci.car_id = c.id
    LEFT JOIN payments p ON p.booking_id = b.id
    WHERE b.id = $1 AND b.user_id = $2
    GROUP BY b.id, u.id, c.id, p.id
  `;

  const { rows } = await pool.query(query, [bookingId, userId]);
  return rows[0];
};

export { getBookingInvoiceById };
