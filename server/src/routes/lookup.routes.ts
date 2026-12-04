import { Router } from "express";

import {
  getCategories,
  getUnits,
} from "../controllers/lookup.controller.js";

import {
  authenticate,
} from "../middleware/auth.middleware.js";

const router = Router();

// Only authenticated users can access these routes.
router.use(authenticate);

router.get("/categories", getCategories);
router.get("/units", getUnits);

export default router;