import express from "express";
import cors from "cors";
import helmet from "helmet";
import pool from "./config/db.js";
const app = express();
const PORT = Number(process.env.PORT || 3000);
// Application middleware
app.use(helmet());
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());
/**
 * Verifies that the Express API is running.
 */
app.get("/", (req, res) => {
    res.json({
        message: "StockFlow API is running",
    });
});
/**
 * Health check endpoint.
 * Verifies communication between Express and PostgreSQL.
 */
app.get("/api/health", async (req, res) => {
    try {
        await pool.query("SELECT 1");
        res.status(200).json({
            status: "healthy",
            database: "connected",
        });
    }
    catch (error) {
        console.error("Database connection failed:", error);
        res.status(503).json({
            status: "unhealthy",
            database: "disconnected",
        });
    }
});
// Start the HTTP server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`StockFlow API running on port ${PORT}`);
});
