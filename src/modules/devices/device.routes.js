import { Router } from "express";

import { protect } from "../../middleware/auth.middleware.js";

import {
  register,
  list,
  details,
  update,
  remove,
} from "./device.controller.js";

const router = Router();

router.use(protect);

router.post("/register", ...register);
router.get("/", list);
router.get("/:id", ...details);
router.patch("/:id", ...update);
router.delete("/:id", ...remove);

export default router;
