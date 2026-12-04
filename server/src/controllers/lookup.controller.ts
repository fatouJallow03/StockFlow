import type { Request, Response } from "express";
import pool from "../config/db.js";

/**
 * Retrieves categories for product forms and filters.
 */
export async function getCategories(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const result = await pool.query(
      "SELECT id, name FROM categories ORDER BY name"
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Failed to retrieve categories:", error);

    res.status(500).json({
      message: "Could not retrieve categories.",
    });
  }
}

/**
 * Retrieves the measurement units used by our products.
 */
export async function getUnits(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const result = await pool.query(
      "SELECT id, name, symbol FROM units ORDER BY name"
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Failed to retrieve units:", error);

    res.status(500).json({
      message: "Could not retrieve units.",
    });
  }
}