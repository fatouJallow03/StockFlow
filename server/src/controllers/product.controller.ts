import type { Request, Response } from "express";
import { z } from "zod";
import pool from "../config/db.js";

// Defines the information needed to create a product.
const productSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category_id: z.string().uuid(),
  unit_id: z.string().uuid(),
  description: z.string().nullable().optional(),
  image_url: z.string().url().nullable().optional(),
  low_stock_threshold: z.number().min(0).max(99999999.99),
});

const updateSchema = productSchema
  .omit({ unit_id: true })
  .partial();

// Joins products with their categories and measurement units.
const productQuery = `
  SELECT
    p.*,
    c.name AS category_name,
    u.name AS unit_name,
    u.symbol AS unit_symbol,
    (p.quantity <= p.low_stock_threshold) AS low_stock
  FROM products p
  JOIN categories c ON p.category_id = c.id
  JOIN units u ON p.unit_id = u.id
`;

/**
 * Retrieves active products from our inventory.
 *
 * Users can search by name, filter by category
 * or choose to only view products with low stock.
 */
export async function getProducts(
  req: Request,
  res: Response
): Promise<void> {
  const { search, category, lowStock } = req.query;

  const values: string[] = [];
  const conditions = ["p.is_active = TRUE"];

  if (typeof search === "string" && search.trim()) {
    values.push(`%${search.trim()}%`);
    conditions.push(`p.name ILIKE $${values.length}`);
  }

  if (typeof category === "string" && category) {
    if (!z.string().uuid().safeParse(category).success) {
      res.status(400).json({
        message: "Invalid category.",
      });
      return;
    }

    values.push(category);
    conditions.push(`p.category_id = $${values.length}`);
  }

  if (lowStock === "true") {
    conditions.push("p.quantity <= p.low_stock_threshold");
  }

  try {
    const result = await pool.query(
      `${productQuery}
       WHERE ${conditions.join(" AND ")}
       ORDER BY p.name`,
      values
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Failed to retrieve products:", error);

    res.status(500).json({
      message: "Could not retrieve products.",
    });
  }
}

/**
 * Retrieves one product using its ID.
 */
export async function getProduct(
  req: Request,
  res: Response
): Promise<void> {
  const id = z.string().uuid().safeParse(req.params.id);

  if (!id.success) {
    res.status(400).json({ message: "Invalid product ID." });
    return;
  }

  try {
    const result = await pool.query(
      `${productQuery}
       WHERE p.id = $1 AND p.is_active = TRUE`,
      [id.data]
    );

    if (!result.rows.length) {
      res.status(404).json({
        message: "Product not found.",
      });
      return;
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Failed to retrieve product:", error);

    res.status(500).json({
      message: "Could not retrieve product.",
    });
  }
}

/**
 * Allows an admin to create a new product.
 *
 * Products start with zero stock because quantity
 * should only change through stock movements.
 */
export async function createProduct(
  req: Request,
  res: Response
): Promise<void> {
  const validation = productSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid product information.",
      errors: validation.error.issues,
    });
    return;
  }

  const product = validation.data;

  try {
    const result = await pool.query(
      `INSERT INTO products (
        name,
        category_id,
        unit_id,
        description,
        image_url,
        low_stock_threshold
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *`,
      [
        product.name,
        product.category_id,
        product.unit_id,
        product.description ?? null,
        product.image_url ?? null,
        product.low_stock_threshold,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Failed to create product:", error);

    if ((error as { code?: string }).code === "23503") {
      res.status(400).json({
        message: "Invalid category or measurement unit.",
      });
      return;
    }

    res.status(500).json({
      message: "Could not create product.",
    });
  }
}

/**
 * Allows an admin to update an existing product.
 *
 * We only update the fields provided in the request.
 * Quantity is managed separately through stock movements.
 */
export async function updateProduct(
  req: Request,
  res: Response
): Promise<void> {
  const id = z.string().uuid().safeParse(req.params.id);
  const validation = updateSchema.safeParse(req.body);

  if (!id.success || !validation.success) {
    res.status(400).json({
      message: "Invalid product information.",
    });
    return;
  }

  const fields = Object.entries(validation.data);

  if (!fields.length) {
    res.status(400).json({
      message: "No changes provided.",
    });
    return;
  }

  // Zod limits the fields that can be used in the query.
  const updates = fields.map(
    ([field], index) => `${field} = $${index + 1}`
  );

  const values: unknown[] = fields.map(([, value]) => value);

  values.push(id.data);

  try {
    const result = await pool.query(
      `UPDATE products
       SET ${updates.join(", ")}, updated_at = NOW()
       WHERE id = $${values.length}
       AND is_active = TRUE
       RETURNING *`,
      values
    );

    if (!result.rows.length) {
      res.status(404).json({
        message: "Product not found.",
      });
      return;
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error("Failed to update product:", error);

    if ((error as { code?: string }).code === "23503") {
      res.status(400).json({
        message: "Invalid category.",
      });
      return;
    }

    res.status(500).json({
      message: "Could not update product.",
    });
  }
}

/**
 * Archives a product instead of deleting it.
 *
 * This allows us to keep its previous stock movements
 * and maintain the relationships in our database.
 */
export async function archiveProduct(
  req: Request,
  res: Response
): Promise<void> {
  const id = z.string().uuid().safeParse(req.params.id);

  if (!id.success) {
    res.status(400).json({ message: "Invalid product ID." });
    return;
  }

  try {
    const result = await pool.query(
      `UPDATE products
       SET is_active = FALSE, updated_at = NOW()
       WHERE id = $1 AND is_active = TRUE
       RETURNING id`,
      [id.data]
    );

    if (!result.rows.length) {
      res.status(404).json({
        message: "Product not found.",
      });
      return;
    }

    res.json({
      message: "Product archived successfully.",
    });
  } catch (error) {
    console.error("Failed to archive product:", error);

    res.status(500).json({
      message: "Could not archive product.",
    });
  }
}