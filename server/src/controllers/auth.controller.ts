import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { z } from "zod";
import pool from "../config/db.js";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

interface User {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  role: "admin" | "user";
}

/**
 * Allows users to log in with their email and password.
 *
 * We check if the user exists and compare the password
 * with the hashed password stored in our database.
 *
 * If the login is successful, we return a JWT.
 */
export async function login(
  req: Request,
  res: Response
): Promise<void> {
  const validation = loginSchema.safeParse(req.body);

  if (!validation.success) {
    res.status(400).json({
      message: "Invalid email or password.",
    });
    return;
  }

  const { email, password } = validation.data;

  try {
    // Parameterized queries protect us against SQL injection.
    const result = await pool.query<User>(
      `SELECT id, username, email, password_hash, role
       FROM users
       WHERE email = $1 AND is_active = TRUE`,
      [email.toLowerCase()]
    );

    const user = result.rows[0];

    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      res.status(401).json({
        message: "Invalid email or password.",
      });
      return;
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is missing");
    }

    // Creates a token that expires after two hours.
    const token = jwt.sign(
      {
        userId: user.id,
        role: user.role,
      },
      secret,
      {
        algorithm: "HS256",
        expiresIn: "2h",
      }
    );

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Login failed:", error);

    res.status(500).json({
      message: "Something went wrong.",
    });
  }
}