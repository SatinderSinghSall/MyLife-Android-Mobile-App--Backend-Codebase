import mongoose from "mongoose";

import Habit from "./habit.model.js";
import HabitLog from "./habitLog.model.js";
import { AppError } from "../../utils/appError.js";

const toDate = (dateKey) => new Date(`${dateKey}T00:00:00.000Z`);

const toDateKey = (date) => date.toISOString().slice(0, 10);

const getHabit = async (habitId, userId) => {
  if (!mongoose.isValidObjectId(habitId)) {
    throw new AppError("Invalid habit ID.", 400);
  }

  const habit = await Habit.findOne({
    _id: habitId,
    userId,
  });

  if (!habit) {
    throw new AppError("Habit not found.", 404);
  }

  return habit;
};

const isScheduled = (habit, date) => {
  const day = date.getUTCDay();

  if (habit.frequency === "daily") return true;

  return habit.weekdays.includes(day);
};

const getStreakMetrics = (habit, logs) => {
  const logMap = new Map(
    logs.map((log) => [
      toDateKey(log.logDate),
      log.completedCount >= habit.targetCount,
    ]),
  );

  const today = toDateKey(new Date());
  const start = new Date(habit.startDate);
  const startKey = toDateKey(start);

  const todayDate = toDate(today);
  const startDate = toDate(startKey);

  const completedDates = logs
    .filter((log) => log.completedCount >= habit.targetCount)
    .map((log) => toDateKey(log.logDate))
    .sort();

  let longestStreak = 0;
  let runningStreak = 0;
  let currentStreak = 0;

  // Evaluate scheduled days from habit start through today.
  // Cap calculation at two years to keep requests inexpensive.
  const days = Math.min(
    730,
    Math.max(
      0,
      Math.floor((todayDate.getTime() - startDate.getTime()) / 86400000) + 1,
    ),
  );

  let previousCompleted = false;

  for (let offset = 0; offset < days; offset++) {
    const date = new Date(startDate.getTime() + offset * 86400000);

    if (!isScheduled(habit, date)) continue;

    const completed = logMap.get(toDateKey(date)) === true;

    if (completed) {
      runningStreak = previousCompleted ? runningStreak + 1 : 1;
      longestStreak = Math.max(longestStreak, runningStreak);
    } else {
      runningStreak = 0;
    }

    previousCompleted = completed;
  }

  // Current streak ends today if completed; otherwise yesterday.
  const todayIsCompleted = logMap.get(today) === true;
  let cursor = new Date(todayDate);
  let checkedDays = 0;

  if (!todayIsCompleted) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  while (cursor >= startDate && checkedDays < 730) {
    if (isScheduled(habit, cursor)) {
      if (logMap.get(toDateKey(cursor)) === true) {
        currentStreak++;
      } else {
        break;
      }
    }

    cursor.setUTCDate(cursor.getUTCDate() - 1);
    checkedDays++;
  }

  return {
    currentStreak,
    longestStreak,
    totalCompletedDays: completedDates.length,
  };
};

export const completeHabit = async (
  habitId,
  userId,
  { date, completedCount, note },
) => {
  const habit = await getHabit(habitId, userId);
  const logDate = toDate(date);

  if (logDate < toDate(toDateKey(habit.startDate))) {
    throw new AppError("Date is before this habit's start date.", 400);
  }

  if (!isScheduled(habit, logDate)) {
    throw new AppError("This habit is not scheduled for that date.", 400);
  }

  const count = completedCount ?? habit.targetCount;

  if (count > habit.targetCount) {
    throw new AppError("Completion count cannot exceed the habit target.", 400);
  }

  const log = await HabitLog.findOneAndUpdate(
    {
      userId,
      habitId: habit._id,
      logDate,
    },
    {
      $set: {
        completedCount: count,
        note: note ?? "",
      },
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );

  return log;
};

export const getHabitHistory = async (
  habitId,
  userId,
  { from, to, page, limit },
) => {
  await getHabit(habitId, userId);

  const filter = {
    userId,
    habitId,
  };

  if (from || to) {
    filter.logDate = {};

    if (from) filter.logDate.$gte = toDate(from);
    if (to) filter.logDate.$lte = toDate(to);
  }

  const [logs, total] = await Promise.all([
    HabitLog.find(filter)
      .sort({ logDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    HabitLog.countDocuments(filter),
  ]);

  return {
    logs,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const updateHabitLog = async (habitId, logId, userId, changes) => {
  await getHabit(habitId, userId);

  const log = await HabitLog.findOne({
    _id: logId,
    habitId,
    userId,
  });

  if (!log) {
    throw new AppError("Habit log not found.", 404);
  }

  const habit = await getHabit(habitId, userId);

  if (changes.completedCount > habit.targetCount) {
    throw new AppError("Completion count cannot exceed the habit target.", 400);
  }

  log.completedCount = changes.completedCount;

  if (changes.note !== undefined) {
    log.note = changes.note;
  }

  await log.save();

  return log;
};

export const deleteHabitLog = async (habitId, logId, userId) => {
  await getHabit(habitId, userId);

  const log = await HabitLog.findOneAndDelete({
    _id: logId,
    habitId,
    userId,
  });

  if (!log) {
    throw new AppError("Habit log not found.", 404);
  }

  return { message: "Habit completion removed." };
};

export const getHabitStats = async (habitId, userId) => {
  const habit = await getHabit(habitId, userId);

  const logs = await HabitLog.find({
    userId,
    habitId,
  })
    .sort({ logDate: 1 })
    .lean();

  const streaks = getStreakMetrics(habit, logs);

  const today = toDateKey(new Date());
  const todayLog = logs.find((log) => toDateKey(log.logDate) === today);

  const last30Days = [];
  const todayDate = toDate(today);

  let scheduledDays = 0;
  let completedScheduledDays = 0;

  for (let offset = 29; offset >= 0; offset--) {
    const date = new Date(todayDate.getTime() - offset * 86400000);

    const dateKey = toDateKey(date);
    const scheduled = isScheduled(habit, date);
    const log = logs.find((item) => toDateKey(item.logDate) === dateKey);

    const completed = Boolean(log) && log.completedCount >= habit.targetCount;

    if (scheduled) {
      scheduledDays++;
      if (completed) completedScheduledDays++;
    }

    last30Days.push({
      date: dateKey,
      scheduled,
      completed,
    });
  }

  return {
    habitId: habit._id,
    targetCount: habit.targetCount,
    todayCompleted: Boolean(
      todayLog && todayLog.completedCount >= habit.targetCount,
    ),
    streaks,
    last30Days: {
      scheduledDays,
      completedDays: completedScheduledDays,
      completionRate: scheduledDays
        ? Math.round((completedScheduledDays / scheduledDays) * 100)
        : 0,
      entries: last30Days,
    },
  };
};
