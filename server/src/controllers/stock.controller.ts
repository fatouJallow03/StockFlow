import type { Request, Response } from "express";
import type { PoolClient } from "pg";
import { z } from "zod";
import pool from "../config/db.js";

const stockSchema = z.object({
  product_id: z.string().uuid(),
  type: z.enum(["in", "out"]),
  quantity: z.number()
    .positive()
    .max(99999999.99)
    .multipleOf(0.01),
  note: z.string().trim().max(500).optional(),
});

/**
 * Registers incoming or outgoing stock.
 *
 * We use a transaction because updating the product
 * quantity and creating a stock movement need to
 * happen together.
 *
 * If one operation fails, both changes are rolled back.
 */
export async function createStockMovement(
  req: Request,
  res: Response
): Promise<void> {
  const validation = stockSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid stock movement.",
      errors: validation.error.issues,
    });
    return;
  }

  if (!req.user) {
    res.status(401).json({
      message: "Authentication required.",
    });
    return;
  }

  const movement = validation.data;

  let client: PoolClient | undefined;

  try {
    client = await pool.connect();

    await client.query("BEGIN");

    // Locks the product while we change its stock.
    const productResult = await client.query(
      `SELECT id, quantity
       FROM products
       WHERE id = $1 AND is_active = TRUE
       FOR UPDATE`,
      [movement.product_id]
    );

    if (!productResult.rows.length) {
      await client.query("ROLLBACK");

      res.status(404).json({
        message: "Product not found.",
      });
      return;
    }

    const change =
      movement.type === "in"
        ? movement.quantity
        : -movement.quantity;

    // Prevents the quantity from becoming negative.
    const updatedProduct = await client.query(
      `UPDATE products
       SET quantity = quantity + $1::numeric,
           updated_at = NOW()
       WHERE id = $2
       AND quantity + $1::numeric >= 0
       RETURNING *`,
      [change, movement.product_id]
    );

    if (!updatedProduct.rows.length) {
      await client.query("ROLLBACK");

      res.status(409).json({
        message: "Not enough stock available.",
      });
      return;
    }

    // Saves who registered the stock movement.
    const stockResult = await client.query(
      `INSERT INTO stock_movements (
        product_id,
        user_id,
        type,
        quantity,
        note
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *`,
      [
        movement.product_id,
        req.user.id,
        movement.type,
        movement.quantity,
        movement.note ?? null,
      ]
    );

    await client.query("COMMIT");

    res.status(201).json({
      message: "Stock updated successfully.",
      product: updatedProduct.rows[0],
      movement: stockResult.rows[0],
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(console.error);
    }

    console.error("Stock movement failed:", error);

    res.status(500).json({
      message: "Could not update stock.",
    });
  } finally {
    client?.release();
  }
}

/**
 * Retrieves our stock movement history.
 *
 * We join products and users to show which product
 * was changed and who registered the movement.
 */
export async function getStockMovements(
  req: Request,
  res: Response
): Promise<void> {
  const { product } = req.query;

  const values: string[] = [];
  let condition = "";

  if (typeof product === "string" && product) {
    if (!z.string().uuid().safeParse(product).success) {
      res.status(400).json({
        message: "Invalid product ID.",
      });
      return;
    }

    values.push(product);
    condition = "WHERE sm.product_id = $1";
  }

  try {
    const result = await pool.query(
      `SELECT
        sm.id,
        sm.product_id,
        sm.user_id,
        sm.type,
        sm.quantity,
        sm.note,
        sm.created_at,
        p.name AS product_name,
        u.username,
        units.symbol AS unit_symbol
       FROM stock_movements sm
       JOIN products p ON sm.product_id = p.id
       JOIN users u ON sm.user_id = u.id
       JOIN units ON p.unit_id = units.id
       ${condition}
       ORDER BY sm.created_at DESC
       LIMIT 200`,
      values
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Failed to retrieve stock movements:", error);

    res.status(500).json({
      message: "Could not retrieve stock movements.",
    });
  }
}