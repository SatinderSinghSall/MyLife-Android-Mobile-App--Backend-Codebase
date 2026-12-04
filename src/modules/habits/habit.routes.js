import { Router } from "express";

import { protect } from "../../middleware/auth.middleware.js";

import {
  createHabitLog,
  listHabitLogs,
  editHabitLog,
  removeHabitLog,
  habitStats,
} from "./habit.controller.js";

import { AppError } from "../../utils/appError.js";
import mongoose from "mongoose";

const router = Router({ mergeParams: true });

router.use(protect);

const validateIds = (req, res, next) => {
  const ids = [req.params.habitId];

  if (req.params.logId) {
    ids.push(req.params.logId);
  }

  if (!ids.every(mongoose.isValidObjectId)) {
    return next(new AppError("Invalid ID.", 400));
  }

  next();
};

router.post("/:habitId/logs", validateIds, ...createHabitLog);

router.get("/:habitId/logs", validateIds, ...listHabitLogs);

router.patch("/:habitId/logs/:logId", validateIds, ...editHabitLog);

router.delete("/:habitId/logs/:logId", validateIds, removeHabitLog);

router.get("/:habitId/stats", validateIds, habitStats);

export default router;
