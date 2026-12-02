import pg from "pg";
import dotenv from "dotenv";
dotenv.config();
const { Pool } = pg;
/**
 * PostgreSQL connection pool.
 *
 * Reuses database connections across API requests.
 * Credentials are supplied through environment variables.
 */
const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    database: process.env.POSTGRES_DB,
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
});
export default pool;
