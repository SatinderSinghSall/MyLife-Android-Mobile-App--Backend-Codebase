import { Router } from "express";
import { protect } from "../../middleware/auth.middleware.js";

import {
  financialSummary,
  monthlyReport,
  categoryBreakdown,
  financialTrend,
} from "./analytics.controller.js";

const router = Router();

router.use(protect);

router.get("/", financialSummary);
router.get("/monthly", monthlyReport);
router.get("/categories", categoryBreakdown);
router.get("/trend", financialTrend);

export default router;
