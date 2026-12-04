import { Router } from "express";
import { login } from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = Router();

// Public route used to log in.
router.post("/login", login);

// Protected route used to retrieve the logged-in user.
router.get("/me", authenticate, (req, res) => {
  res.json({
    user: req.user,
  });
});

export default router;