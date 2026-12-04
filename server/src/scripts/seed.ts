import pg from "pg";
import bcrypt from "bcrypt";

const { Pool } = pg;

/**
 * Uses the database admin account because our
 * normal application account cannot create users.
 */
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.POSTGRES_DB,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
});

interface SeedUser {
  id: string;
}

interface Product {
  id: string;
  low_stock_threshold: string;
}

/**
 * Creates test users and stock movements for our database.
 *
 * We use a transaction so that all the seed data is saved
 * together. If something fails, we roll back the changes.
 */
async function seed() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (!adminPassword || !userPassword) {
    throw new Error("Missing seed account passwords");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Hashes passwords before storing them in the database.
    const adminHash = await bcrypt.hash(adminPassword, 12);
    const userHash = await bcrypt.hash(userPassword, 12);

    const usernames = [
      "admin",
      "sarah",
      "john",
      "emily",
      "michael",
      "anna",
      "david",
      "sophie",
      "daniel",
      "olivia",
      "james",
      "emma",
      "noah",
      "mia",
      "lucas",
      "ava",
      "adam",
      "ella",
      "alex",
      "lily",
    ];

    const users: SeedUser[] = [];

    // Creates one admin and nineteen regular users.
    for (const username of usernames) {
      const isAdmin = username === "admin";
      const email = `${username}@stockflow.example`;

      await client.query(
        `INSERT INTO users (
          username, email, password_hash, role
        )
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (email) DO NOTHING`,
        [
          username,
          email,
          isAdmin ? adminHash : userHash,
          isAdmin ? "admin" : "user",
        ]
      );

      const result = await client.query<SeedUser>(
        "SELECT id FROM users WHERE email = $1",
        [email]
      );

      users.push(result.rows[0]);
    }

    // Retrieves products that do not have stock history yet.
    const products = await client.query<Product>(
      `SELECT p.id, p.low_stock_threshold
       FROM products p
       WHERE p.quantity = 0
       AND NOT EXISTS (
         SELECT 1
         FROM stock_movements sm
         WHERE sm.product_id = p.id
       )
       ORDER BY p.name`
    );

    /**
     * Adds an incoming and outgoing movement for each product.
     *
     * We also update the product quantity so that the
     * current stock matches the movement history.
     */
    for (const [index, product] of products.rows.entries()) {
      const threshold = Number(product.low_stock_threshold);

      const stockIn = Math.max(10, threshold * 4);

      const stockOut =
        index % 4 === 0
          ? stockIn - Math.floor(threshold / 2)
          : Math.floor(stockIn * 0.3);

      const incomingUser = users[index % users.length];

      const outgoingUser = users[(index + 1) % users.length];

      await client.query(
        `INSERT INTO stock_movements
         (product_id, user_id, type, quantity, note, created_at)
         VALUES ($1, $2, 'in', $3, $4, NOW() - INTERVAL '2 days')`,
        [product.id, incomingUser.id, stockIn, "Supplier delivery"]
      );

      await client.query(
        `INSERT INTO stock_movements
         (product_id, user_id, type, quantity, note, created_at)
         VALUES ($1, $2, 'out', $3, $4, NOW() - INTERVAL '1 day')`,
        [product.id, outgoingUser.id, stockOut, "Stock used"]
      );

      await client.query(
        `UPDATE products
         SET quantity = $1, updated_at = NOW()
         WHERE id = $2`,
        [stockIn - stockOut, product.id]
      );
    }

    await client.query("COMMIT");

    console.log("Database seeded successfully.");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

seed()
  .catch((error) => {
    console.error("Seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());