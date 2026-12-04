import {
  completeHabit,
  getHabitHistory,
  updateHabitLog,
  deleteHabitLog,
  getHabitStats,
} from "./habit.service.js";

import {
  createHabitLogSchema,
  updateHabitLogSchema,
  habitHistoryQuerySchema,
} from "./habit.validation.js";

import { AppError } from "../../utils/appError.js";

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const validate = (schema, source) => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    return next(
      new AppError(
        result.error.issues.map((issue) => issue.message).join(", "),
        400,
      ),
    );
  }

  if (source === "query") {
    req.validatedQuery = result.data;
  } else {
    req[source] = result.data;
  }

  next();
};

export const createHabitLog = [
  validate(createHabitLogSchema, "body"),
  asyncHandler(async (req, res) => {
    const log = await completeHabit(req.params.habitId, req.user.id, req.body);

    res.status(201).json({
      success: true,
      message: "Habit completion saved.",
      data: log,
    });
  }),
];

export const listHabitLogs = [
  validate(habitHistoryQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const result = await getHabitHistory(
      req.params.habitId,
      req.user.id,
      req.validatedQuery,
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  }),
];

export const editHabitLog = [
  validate(updateHabitLogSchema, "body"),
  asyncHandler(async (req, res) => {
    const log = await updateHabitLog(
      req.params.habitId,
      req.params.logId,
      req.user.id,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Habit completion updated.",
      data: log,
    });
  }),
];

export const removeHabitLog = asyncHandler(async (req, res) => {
  const result = await deleteHabitLog(
    req.params.habitId,
    req.params.logId,
    req.user.id,
  );

  res.status(200).json({
    success: true,
    ...result,
  });
});

export const habitStats = asyncHandler(async (req, res) => {
  const result = await getHabitStats(req.params.habitId, req.user.id);

  res.status(200).json({
    success: true,
    data: result,
  });
});
