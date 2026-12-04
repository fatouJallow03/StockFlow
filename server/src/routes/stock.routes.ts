import { Router } from "express";

import {
  createStockMovement,
  getStockMovements,
} from "../controllers/stock.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

const router = Router();

// Both admins and users can manage stock movements.
router.use(authenticate);

router.get("/", getStockMovements);
router.post("/", createStockMovement);

export default router;