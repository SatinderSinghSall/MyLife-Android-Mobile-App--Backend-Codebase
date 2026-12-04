import { Router } from "express";
import { protect } from "../../middleware/auth.middleware.js";
import { dashboard } from "./dashboard.controller.js";

const router = Router();

router.use(protect);
router.get("/", dashboard);

export default router;
