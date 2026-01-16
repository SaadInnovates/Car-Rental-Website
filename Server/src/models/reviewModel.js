import pool from "../config/db.js";

const addReview = async (userId, carId, rating, comment) => {
  const { rows } = await pool.query(
    `INSERT INTO reviews(user_id, car_id, rating, comment) VALUES($1,$2,$3,$4) RETURNING *`,
    [userId, carId, rating, comment]
  );
  return rows[0];
};

const editReview = async (reviewId, userId, rating, comment) => {
  const { rows } = await pool.query(
    `UPDATE reviews SET rating=$1, comment=$2 WHERE id=$3 AND user_id=$4 RETURNING *`,
    [rating, comment, reviewId, userId]
  );
  return rows[0];
};

const deleteReview = async (reviewId, userId) => {
  const { rows } = await pool.query(
    `DELETE FROM reviews WHERE id=$1 AND user_id=$2 RETURNING *`,
    [reviewId, userId]
  );
  return rows[0];
};

const getReviewsByCarId = async (carId) => {
  const { rows } = await pool.query(
    `SELECT r.*, u.profile_image,u.name AS user_name FROM reviews r JOIN users u ON r.user_id = u.id WHERE car_id=$1 ORDER BY created_at DESC`,
    [carId]
  );
  return rows;
};

export { addReview, editReview, deleteReview, getReviewsByCarId };
