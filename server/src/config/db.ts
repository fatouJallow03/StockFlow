import pg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

/**
 * Creates a connection pool for PostgreSQL.
 *
 * We use a pool so we can reuse database connections
 * instead of creating a new connection for every request.
 *
 * We use environment variables to avoid writing
 * database credentials directly in our code.
 */
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.POSTGRES_DB,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
});

export default pool;