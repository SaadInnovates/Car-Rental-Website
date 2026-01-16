import pool from "../config/db.js";

// Create a new user
const createUser = async (name, email, hashedPassword) => {
  const query = `
    INSERT INTO users 
    (name, email, password, role, is_verified)
    VALUES ($1, $2, $3, 'user', false)
    RETURNING id, name, email, role, is_verified, created_at
  `;

  const values = [name, email, hashedPassword];

  const result = await pool.query(query, values);
  return result.rows[0];
};

// Get user by email
const getUserByEmail = async (email) => {
  const query = `SELECT * FROM users WHERE email = $1`;
  const result = await pool.query(query, [email]);
  return result.rows[0];
};

// Get user by ID
const getUserById = async (id) => {
  const query = `SELECT * FROM users WHERE id = $1`;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// Mark user as verified
const markUserVerified = async (id) => {
  const query = `
    UPDATE users
    SET is_verified = true,
        updated_at = NOW()
    WHERE id = $1
    RETURNING *;
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

const updateUserPassword = async (userId, hashedPassword) => {
  try {
    const query =
      "UPDATE users SET password = $1 WHERE id = $2 RETURNING id, email, name, is_verified, role";
    const values = [hashedPassword, userId];
    const res = await pool.query(query, values);
    return res.rows[0];
  } catch (error) {
    console.error("Error updating user password:", error);
    throw error;
  }
};

// Update user by ID
const updateUserById = async (id, data) => {
  const { name, email, phone, profile_image } = data;

  const query = `
    UPDATE users
    SET name = $1,
        email = COALESCE($2, email),
        phone = $3,
        profile_image = COALESCE($4, profile_image),
        updated_at = NOW()
    WHERE id = $5
    RETURNING id, name, email, phone, profile_image, role, is_verified, updated_at;
  `;

  const result = await pool.query(query, [
    name,
    email,
    phone,
    profile_image,
    id,
  ]);
  return result.rows[0];
};

// Delete user by ID
const deleteUserById = async (id) => {
  const query = `DELETE FROM users WHERE id = $1`;
  await pool.query(query, [id]);
};

const getBookingsByUserId = async (userId) => {
  const query = `
    SELECT b.id, c.brand, c.model, c.city, b.start_date, b.end_date, b.status
    FROM bookings b
    JOIN cars c ON b.car_id = c.id
    WHERE b.user_id = $1
    ORDER BY b.start_date DESC
  `;
  const result = await pool.query(query, [userId]);
  return result.rows;
};

// Update user role to host
const becomeHostById = async (id) => {
  const query = `
    UPDATE users
    SET role = 'host',
        updated_at = NOW()
    WHERE id = $1
    RETURNING id, name, email, role;
  `;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

// Check host status
const getUserRoleById = async (id) => {
  const query = `SELECT role FROM users WHERE id = $1`;
  const result = await pool.query(query, [id]);
  return result.rows[0];
};

const getCarById = async (carId, hostId) => {
  const { rows } = await pool.query(
    `SELECT * FROM cars WHERE id = $1 AND host_id = $2`,
    [carId, hostId]
  );
  return rows[0];
};

const updateBookingStatus = async (bookingId, hostId, status) => {
  const { rows } = await pool.query(
    `
    UPDATE bookings b
    SET status = $1
    FROM cars c
    WHERE b.id = $2
      AND b.car_id = c.id
      AND c.host_id = $3
    RETURNING b.*
    `,
    [status, bookingId, hostId]
  );

  return rows[0];
};

const blockCarDates = async (carId, startDate, endDate) => {
  const query = `
    INSERT INTO car_unavailable_dates (car_id, unavailable_date)
    SELECT $1, generate_series($2::date, $3::date, '1 day')
    ON CONFLICT DO NOTHING
  `;

  await pool.query(query, [carId, startDate, endDate]);
};

const getUnavailableDates = async (carId) => {
  const { rows } = await pool.query(
    `SELECT unavailable_date FROM car_unavailable_dates WHERE car_id = $1`,
    [carId]
  );
  return rows;
};

export {
  createUser,
  getUserByEmail,
  getUserById,
  markUserVerified,
  updateUserById,
  deleteUserById,
  getBookingsByUserId,
  becomeHostById,
  getUserRoleById,
  getCarById,
  updateBookingStatus,
  blockCarDates,
  getUnavailableDates,
  updateUserPassword,
};
