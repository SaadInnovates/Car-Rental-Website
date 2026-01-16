import pool from "../config/db.js";

/* ================= DASHBOARD ================= */

// Get all cars owned by host
const getHostCars = async (hostId) => {
  const query = `
    SELECT *
    FROM cars
    WHERE host_id = $1
    ORDER BY created_at DESC
  `;
  const { rows } = await pool.query(query, [hostId]);
  return rows;
};

// All booking requests with renter details
const getAllHostBookingRequests = async (hostId) => {
  const query = `
    SELECT 
      b.id,
      b.start_date,
      b.end_date,
      b.status,
      b.total_price,
      b.created_at,
      u.id AS renter_id,
      u.name AS renter_name,
      u.email AS renter_email,
      c.brand,
      c.model
    FROM bookings b
    JOIN cars c ON b.car_id = c.id
    JOIN users u ON b.user_id = u.id
    WHERE c.host_id = $1
    ORDER BY b.created_at DESC
  `;
  const { rows } = await pool.query(query, [hostId]);
  return rows;
};

// Get total earnings (completed bookings only)
const getHostEarnings = async (hostId) => {
  const query = `
    SELECT COALESCE(SUM(b.total_price), 0) AS total
    FROM bookings b
    JOIN cars c ON b.car_id = c.id
    WHERE c.host_id = $1
      AND b.status = 'completed'
  `;
  const { rows } = await pool.query(query, [hostId]);
  return rows[0].total;
};

/* ================= CAR CRUD ================= */

// Add new car
const createCar = async (data) => {
  const {
    host_id,
    brand,
    model,
    year,
    car_type,
    city,
    price_per_day,
    description,
    seats,
    transmission,
    fuel_type,
    features_json,
  } = data;

  const query = `
    INSERT INTO cars
    (host_id, brand, model, year, car_type, city, price_per_day, description, seats, transmission, fuel_type, features_json)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
    RETURNING *
  `;

  const values = [
    host_id,
    brand,
    model,
    year,
    car_type,
    city,
    price_per_day,
    description,
    seats,
    transmission,
    fuel_type,
    features_json || {},
  ];

  const { rows } = await pool.query(query, values);
  return rows[0];
};

// Update car
const updateCar = async (carId, hostId, data) => {
  const query = `
    UPDATE cars
    SET brand=$1, model=$2, year=$3, car_type=$4,
        city=$5, price_per_day=$6, description=$7
    WHERE id=$8 AND host_id=$9
    RETURNING *
  `;

  const values = [
    data.brand,
    data.model,
    data.year,
    data.car_type,
    data.city,
    data.price_per_day,
    data.description,
    carId,
    hostId,
  ];

  const { rows } = await pool.query(query, values);
  return rows[0];
};

// Delete car
const deleteCar = async (carId, hostId) => {
  await pool.query("DELETE FROM cars WHERE id=$1 AND host_id=$2", [
    carId,
    hostId,
  ]);
};

// Toggle availability
const toggleCarAvailability = async (carId, hostId, status) => {
  const { rows } = await pool.query(
    `
    UPDATE cars
    SET is_available = $1
    WHERE id = $2 AND host_id = $3
    RETURNING *
    `,
    [status, carId, hostId]
  );
  return rows[0];
};

const getCarById = async (carId, hostId) => {
  const { rows } = await pool.query(
    `SELECT * FROM cars WHERE id = $1 AND host_id = $2`,
    [carId, hostId]
  );
  return rows[0];
};

// Update booking status (approve/reject/complete)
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

// Block car unavailable dates
const blockCarDates = async (carId, startDate, endDate) => {
  if (new Date(startDate) > new Date(endDate)) {
    throw new Error("Start date cannot be after end date");
  }

  const today = new Date();
  if (new Date(endDate) < today) {
    throw new Error("Cannot block past dates");
  }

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

/* ================= EARNINGS ================= */

// Lifetime earnings
const getLifetimeEarnings = async (hostId) => {
  const query = `
    SELECT COALESCE(SUM(b.total_price), 0) AS total
    FROM bookings b
    JOIN cars c ON b.car_id = c.id
    WHERE c.host_id = $1
      AND b.status = 'completed'
  `;
  const { rows } = await pool.query(query, [hostId]);
  return rows[0].total;
};

// Monthly earnings breakdown
const getMonthlyEarnings = async (hostId) => {
  const query = `
    SELECT 
      TO_CHAR(b.created_at, 'YYYY-MM') AS month,
      SUM(b.total_price) AS total
    FROM bookings b
    JOIN cars c ON b.car_id = c.id
    WHERE c.host_id = $1
      AND b.status = 'completed'
    GROUP BY month
    ORDER BY month DESC
  `;
  const { rows } = await pool.query(query, [hostId]);
  return rows;
};

/* ================= CAR IMAGES ================= */

const insertCarImage = async (carId, imageUrl) => {
  const { rows } = await pool.query(
    `INSERT INTO car_images (car_id, image_url)
     VALUES ($1,$2)
     RETURNING *`,
    [carId, imageUrl]
  );
  return rows[0];
};

const getCarImagesByCarId = async (carId) => {
  const { rows } = await pool.query(
    `SELECT * FROM car_images WHERE car_id = $1`,
    [carId]
  );
  return rows;
};

const deleteCarImagesByCarId = async (carId) => {
  await pool.query(`DELETE FROM car_images WHERE car_id = $1`, [carId]);
};

const getCarImageById = async (imageId) => {
  const { rows } = await pool.query(`SELECT * FROM car_images WHERE id = $1`, [
    imageId,
  ]);
  return rows[0];
};

const deleteCarImageById = async (imageId) => {
  await pool.query(`DELETE FROM car_images WHERE id = $1`, [imageId]);
};

// Unblock a specific date for a car
const unblockCarDate = async (carId, date) => {
  const query = `
    DELETE FROM car_unavailable_dates
    WHERE car_id = $1 AND unavailable_date = $2
  `;
  await pool.query(query, [carId, date]);
};

export {
  getHostCars,
  getHostEarnings,
  createCar,
  updateCar,
  deleteCar,
  toggleCarAvailability,
  getCarById,
  updateBookingStatus,
  blockCarDates,
  getUnavailableDates,
  getAllHostBookingRequests,
  getLifetimeEarnings,
  getMonthlyEarnings,
  insertCarImage,
  getCarImagesByCarId,
  deleteCarImagesByCarId,
  getCarImageById,
  deleteCarImageById,
  unblockCarDate,
};
