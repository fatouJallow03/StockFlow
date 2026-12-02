import express, { type Request, type Response } from "express";
import cors from "cors";
import helmet from "helmet";
import pool from "./config/db.js";

const app = express();
const PORT = Number(process.env.PORT || 3000);

/**
 * Middleware used by our Express application.
 *
 * Helmet adds security headers.
 * CORS allows our React frontend to communicate with the API.
 * express.json allows us to receive JSON data in requests.
 */
app.use(helmet());
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

/**
 * Checks if our Express server is running.
 */
app.get("/", (req: Request, res: Response) => {
  res.json({
    message: "StockFlow API is running",
  });
});

/**
 * Checks if our backend can connect to PostgreSQL.
 *
 * We use SELECT 1 because we only want to test the
 * connection without retrieving any actual data.
 *
 * If the connection fails, we return status code 503
 * to show that the service is unavailable.
 */
app.get("/api/health", async (req: Request, res: Response) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      status: "healthy",
      database: "connected",
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(503).json({
      status: "unhealthy",
      database: "disconnected",
    });
  }
});

/**
 * Starts our Express server.
 *
 * We use 0.0.0.0 so the server can receive requests
 * from outside its Docker container.
 */
app.listen(PORT, "0.0.0.0", () => {
  console.log(`StockFlow API running on port ${PORT}`);
});