import type {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt from "jsonwebtoken";
import pool from "../config/db.js";

interface AuthUser {
  id: string;
  role: "admin" | "user";
}

// Adds the authenticated user to the Express request.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

/**
 * Checks if the user has a valid JWT.
 *
 * We also check if the account is still active
 * before allowing access to protected routes.
 */
export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      message: "Authentication required.",
    });
    return;
  }

  const token = authorization.slice(7);
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    res.status(500).json({
      message: "Authentication is unavailable.",
    });
    return;
  }

  let userId: string;

  try {
    const decoded = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded === "string" ||
      typeof decoded.userId !== "string"
    ) {
      throw new Error("Invalid token");
    }

    userId = decoded.userId;
  } catch {
    res.status(401).json({
      message: "Invalid or expired token.",
    });
    return;
  }

  try {
    const result = await pool.query<AuthUser>(
      `SELECT id, role
       FROM users
       WHERE id = $1 AND is_active = TRUE`,
      [userId]
    );

    const user = result.rows[0];

    if (!user) {
      res.status(401).json({
        message: "Account is unavailable.",
      });
      return;
    }

    req.user = user;

    next();
  } catch (error) {
    console.error("Authentication failed:", error);

    res.status(500).json({
      message: "Something went wrong.",
    });
  }
}

/**
 * Checks if the logged-in user is an admin.
 *
 * We use this to protect routes where only admins
 * should be able to make changes.
 */
export function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (req.user?.role !== "admin") {
    res.status(403).json({
      message: "Admin access required.",
    });
    return;
  }

  next();
}