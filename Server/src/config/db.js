import pkg from "pg";

// loading environment variables from .env file
import dotenv from "dotenv";
dotenv.config();

const { Pool } = pkg;

// creating a new pool instance using environment variables

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

// testing the connection
pool
  .connect()
  .then((client) => {
    console.log("PostgreSQL connected successfully");
    client.release();
  })
  .catch((err) => {
    console.error("PostgreSQL connection error:", err.message);
  });

export default pool;
