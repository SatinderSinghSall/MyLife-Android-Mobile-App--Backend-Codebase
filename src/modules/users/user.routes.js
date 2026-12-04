import { Router } from "express";

import { protect } from "../../middleware/auth.middleware.js";

import {
  getProfile,
  updateProfile,
  getSettings,
  updateSettings,
  changePassword,
  listSessions,
  logoutAll,
  deleteAccount,
} from "./user.controller.js";

const router = Router();

router.use(protect);

// Profile
router.get("/me", getProfile);
router.patch("/me", ...updateProfile);

// Preferences and settings
router.get("/me/settings", getSettings);
router.patch("/me/settings", ...updateSettings);

// Password
router.patch("/me/password", ...changePassword);

// Account sessions
router.get("/me/sessions", listSessions);
router.delete("/me/sessions", logoutAll);

// Account deactivation
router.delete("/me", ...deleteAccount);

export default router;
