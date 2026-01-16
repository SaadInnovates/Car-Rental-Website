import pool from "../config/db.js";

// ===== Helper Functions =====
const addFilters = (baseQuery, filters, params) => {
  let count = params.length + 1;

  if (filters.city) {
    baseQuery += ` AND TRIM(c.city) ILIKE $${count++}`;
    params.push(`%${filters.city.trim()}%`);
  }

  if (filters.brand && Array.isArray(filters.brand) && filters.brand.length) {
    const brandConditions = filters.brand
      .map((_, i) => `TRIM(c.brand) ILIKE $${count + i}`)
      .join(" OR ");
    baseQuery += ` AND (${brandConditions})`;
    filters.brand.forEach((b) => params.push(`%${b.trim()}%`));
    count += filters.brand.length;
  }

  if (filters.car_type) {
    baseQuery += ` AND TRIM(c.car_type) ILIKE $${count++}`;
    params.push(`%${filters.car_type.trim()}%`);
  }

  if (filters.minPrice) {
    baseQuery += ` AND c.price_per_day >= $${count++}`;
    params.push(Number(filters.minPrice));
  }

  if (filters.maxPrice) {
    baseQuery += ` AND c.price_per_day <= $${count++}`;
    params.push(Number(filters.maxPrice));
  }

  // Filter by unavailable dates
  if (filters.startDate && filters.endDate) {
    baseQuery += ` AND NOT EXISTS (
      SELECT 1 FROM bookings b
      WHERE b.car_id = c.id and b.status != 'rejected'
      AND b.start_date <= $${count} AND b.end_date >= $${count + 1}
    )`;

    baseQuery += `
    AND NOT EXISTS (
      SELECT 1 FROM car_unavailable_dates ud
      WHERE ud.car_id = c.id
      AND ud.unavailable_date BETWEEN $${count} AND $${count + 1}
    )
  `;

    params.push(filters.endDate, filters.startDate); // swap for overlap check
    count += 2;
  }

  return baseQuery;
};

const addSorting = (baseQuery, sort) => {
  if (sort === "price_asc") baseQuery += " ORDER BY c.price_per_day ASC";
  else if (sort === "price_desc") baseQuery += " ORDER BY c.price_per_day DESC";
  else baseQuery += " ORDER BY c.id DESC";

  return baseQuery;
};

// ===== Core Queries =====
const baseCarQuery = `
  SELECT
    c.*,
    COALESCE(AVG(r.rating), 0) AS rating,
    COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'completed') AS total_trips,
    ci.image_url AS image
  FROM cars c
  LEFT JOIN reviews r ON r.car_id = c.id
  LEFT JOIN bookings b ON b.car_id = c.id
  LEFT JOIN car_images ci ON ci.car_id = c.id
  WHERE c.is_available = true
`;

// ===== Main APIs =====

// Search cars with filters and sorting
const searchCars = async (filters = {}) => {
  let params = [];
  let query = baseCarQuery;

  query = addFilters(query, filters, params);
  query += " GROUP BY c.id, ci.image_url";
  query = addSorting(query, filters.sort);

  const { rows } = await pool.query(query, params);
  return rows || [];
};

// Get all cars
const getAllCars = async () => {
  console.log("Fetching all cars...");
  const { rows } = await pool.query(`
    ${baseCarQuery}
    GROUP BY c.id, ci.image_url
    ORDER BY c.id DESC
  `);
  return rows || [];
};

// Get luxury cars
const getLuxuryCars = async () => {
  const { rows } = await pool.query(`
    ${baseCarQuery} AND c.car_type ILIKE '%luxury%'
    GROUP BY c.id, ci.image_url
    ORDER BY c.id DESC
  `);
  return rows || [];
};

// Get car by ID
const getCarById = async (carId) => {
  const { rows } = await pool.query(
    `SELECT c.*, u.id as host_id, u.name AS host_name, u.email AS host_email
     
     FROM cars c
     JOIN users u ON c.host_id = u.id
     WHERE c.id = $1`,
    [carId]
  );
  return rows[0];
};

// Get car images
const getCarImagesByCarId = async (carId) => {
  const { rows } = await pool.query(
    "SELECT * FROM car_images WHERE car_id = $1",
    [carId]
  );

  return rows.map((row) => {
    let path = row.image_url || row.filename || row.url;
    if (!path) return null;

    // Remove any leading 'public/' or 'images/'
    path = path.replace(/^public\/|^images\//, "");
    return { image_url: path };
  });
};

// Get cars by city
const getCarsByCity = async (city) => {
  const { rows } = await pool.query(
    `
    ${baseCarQuery} AND TRIM(c.city) ILIKE $1
    GROUP BY c.id, ci.image_url
    ORDER BY c.id DESC
  `,
    [`%${city.trim()}%`]
  );
  return rows || [];
};

// Get cars by brand
const getCarsByBrand = async (brand) => {
  const { rows } = await pool.query(
    `
    ${baseCarQuery} AND TRIM(c.brand) ILIKE $1
    GROUP BY c.id, ci.image_url
    ORDER BY c.id DESC
  `,
    [`%${brand.trim()}%`]
  );
  return rows || [];
};

// Get cars by type
const getCarsByType = async (type) => {
  const { rows } = await pool.query(
    `
    ${baseCarQuery} AND TRIM(c.car_type) ILIKE $1
    GROUP BY c.id, ci.image_url
    ORDER BY c.id DESC
  `,
    [`%${type.trim()}%`]
  );
  return rows || [];
};

const getCarWithDetails = async (carId) => {
  // Fetch car with host info
  const { rows } = await pool.query(
    `SELECT 
      c.*,
      u.name AS host_name,
      u.email AS host_email,
      u.phone AS host_phone,
      u.profile_image AS host_profile_image,
      u.created_at AS host_since
    FROM cars c
    LEFT JOIN users u ON c.host_id = u.id
    WHERE c.id = $1`,
    [carId]
  );

  if (!rows.length) return null;

  const car = rows[0];

  // Fetch car images
  const images = await pool.query(
    `SELECT image_url FROM car_images WHERE car_id = $1`,
    [carId]
  );
  car.images = images.rows;

  // Fetch reviews
  const reviews = await pool.query(
    `SELECT r.*, u.name AS user_name, u.profile_image AS user_profile_image
     FROM reviews r
     LEFT JOIN users u ON r.user_id = u.id
     WHERE r.car_id = $1
     ORDER BY r.created_at DESC`,
    [carId]
  );
  car.reviews = reviews.rows;

  // Fetch unavailable dates
  const unavailableDates = await pool.query(
    `SELECT unavailable_date FROM car_unavailable_dates WHERE car_id = $1`,
    [carId]
  );
  car.unavailable_dates = unavailableDates.rows.map((d) => d.unavailable_date);

  // Parse features
  let featuresJson = {};
  if (car.features_json && typeof car.features_json === "object") {
    featuresJson = car.features_json; // JSONB object
  }

  car.features = {
    seats: car.seats,
    transmission: car.transmission,
    fuel_type: car.fuel_type,
    ...featuresJson,
  };

  return car;
};

// Get unavailable dates for a car
const getUnavailableDates = async (carId) => {
  const { rows } = await pool.query(
    `SELECT unavailable_date 
     FROM car_unavailable_dates 
     WHERE car_id = $1`,
    [carId]
  );
  return rows.map((row) => row.unavailable_date);
};

export {
  searchCars,
  getAllCars,
  getLuxuryCars,
  getCarById,
  getCarImagesByCarId,
  getCarsByCity,
  getCarsByBrand,
  getCarsByType,
  getCarWithDetails,
  getUnavailableDates,
};
