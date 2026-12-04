import mongoose from "mongoose";

import Task from "../tasks/task.model.js";
import Event from "../events/event.model.js";
import Reminder from "../reminders/reminder.model.js";
import Goal from "../goals/goal.model.js";
import Habit from "../habits/habit.model.js";
import HabitLog from "../habits/habitLog.model.js";
import Notification from "../notifications/notification.model.js";

import { getFinancialSummary } from "../transactions/analytics.service.js";

import {
  getTodayDateKey,
  getZonedDayBounds,
  zonedDateTimeToUtc,
  validateTimezone,
  isValidDateKey,
} from "../../utils/dateRange.js";

import { AppError } from "../../utils/appError.js";

export const getDashboard = async (userId, query = {}) => {
  const timezone = validateTimezone(query.timezone || "Asia/Kolkata");

  const today = query.date || getTodayDateKey(timezone);

  if (!isValidDateKey(today)) {
    throw new AppError("Invalid dashboard date.", 400);
  }

  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid authenticated user.", 401);
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);

  const userFilter = {
    userId: userObjectId,
  };

  // Local calendar-day boundaries for tasks/events/reminders.
  const { start: dayStart, end: dayEnd } = getZonedDayBounds(today, timezone);

  // Seven-day upcoming window.
  const [year, month, day] = today.split("-").map(Number);

  const nextDate = new Date(Date.UTC(year, month - 1, day + 7));

  const nextWeekKey = nextDate.toISOString().slice(0, 10);

  const weekEnd = zonedDateTimeToUtc(nextWeekKey, timezone);

  // Habit logs are stored using UTC midnight date keys.
  const habitDateStart = new Date(`${today}T00:00:00.000Z`);

  const habitDateEnd = new Date(habitDateStart.getTime() + 86400000);

  const [
    tasksToday,
    overdueTasks,
    completedTasksToday,
    totalTasksToday,
    eventsToday,
    upcomingEvents,
    upcomingReminders,
    activeGoals,
    activeHabits,
    todayHabitLogs,
    unreadNotifications,
    financialSummary,
  ] = await Promise.all([
    // Pending tasks due today.
    Task.find({
      ...userFilter,

      dueDate: {
        $gte: dayStart,
        $lt: dayEnd,
      },

      status: {
        $nin: ["completed", "cancelled"],
      },
    })
      .select("title status priority dueDate")
      .sort({
        dueDate: 1,
      })
      .limit(10)
      .lean(),

    // Overdue tasks.
    Task.countDocuments({
      ...userFilter,

      dueDate: {
        $lt: dayStart,
      },

      status: {
        $nin: ["completed", "cancelled"],
      },
    }),

    // Completed tasks due today.
    Task.countDocuments({
      ...userFilter,

      dueDate: {
        $gte: dayStart,
        $lt: dayEnd,
      },

      status: "completed",
    }),

    // Total tasks due today, excluding cancelled.
    Task.countDocuments({
      ...userFilter,

      dueDate: {
        $gte: dayStart,
        $lt: dayEnd,
      },

      status: {
        $ne: "cancelled",
      },
    }),

    // Events occurring today, including events
    // that started before today but end today.
    Event.find({
      ...userFilter,

      startAt: {
        $lt: dayEnd,
      },

      endAt: {
        $gte: dayStart,
      },
    })
      .select("title startAt endAt allDay location")
      .sort({
        startAt: 1,
      })
      .limit(10)
      .lean(),

    // Events starting after today and within 7 days.
    Event.find({
      ...userFilter,

      startAt: {
        $gte: dayEnd,
        $lt: weekEnd,
      },
    })
      .select("title startAt endAt allDay location")
      .sort({
        startAt: 1,
      })
      .limit(10)
      .lean(),

    // Scheduled reminders for the next 7 days.
    Reminder.find({
      ...userFilter,

      status: "scheduled",

      remindAt: {
        $gte: dayStart,
        $lt: weekEnd,
      },
    })
      .select("title remindAt repeat status")
      .sort({
        remindAt: 1,
      })
      .limit(20)
      .lean(),

    // Active goals.
    Goal.find({
      ...userFilter,
      status: "active",
    })
      .select("title progress targetDate status")
      .sort({
        targetDate: 1,
      })
      .limit(10)
      .lean(),

    // Active habits.
    Habit.find({
      ...userFilter,
      isArchived: false,
    })
      .select("title frequency weekdays targetCount color startDate")
      .sort({
        createdAt: -1,
      })
      .limit(50)
      .lean(),

    // Today's habit logs using UTC date keys.
    HabitLog.find({
      ...userFilter,

      logDate: {
        $gte: habitDateStart,
        $lt: habitDateEnd,
      },
    })
      .select("habitId completedCount logDate")
      .lean(),

    // Unread notifications.
    Notification.countDocuments({
      ...userFilter,
      isRead: false,
    }),

    // Current-month financial summary.
    getFinancialSummary(userId, {
      timezone,
    }),
  ]);

  // Determine which habits are scheduled today.
  const weekday = new Date(`${today}T00:00:00.000Z`).getUTCDay();

  const scheduledHabits = activeHabits.filter((habit) => {
    if (habit.frequency === "daily") {
      return true;
    }

    return Array.isArray(habit.weekdays) && habit.weekdays.includes(weekday);
  });

  const completedHabitIds = new Set(
    todayHabitLogs
      .filter((log) => {
        const habit = scheduledHabits.find(
          (item) => item._id.toString() === log.habitId.toString(),
        );

        return habit && log.completedCount >= habit.targetCount;
      })
      .map((log) => log.habitId.toString()),
  );

  const habitsToday = scheduledHabits.map((habit) => ({
    id: habit._id,
    title: habit.title,
    frequency: habit.frequency,
    targetCount: habit.targetCount,
    color: habit.color,

    completed: completedHabitIds.has(habit._id.toString()),
  }));

  const completedHabits = habitsToday.filter((habit) => habit.completed).length;

  const pendingTasksToday = Math.max(0, totalTasksToday - completedTasksToday);

  return {
    date: today,
    timezone,

    taskSummary: {
      dueToday: totalTasksToday,
      completedToday: completedTasksToday,
      pendingToday: pendingTasksToday,
      overdue: overdueTasks,
      tasks: tasksToday,
    },

    calendar: {
      today: eventsToday,
      upcoming: upcomingEvents,
    },

    reminders: {
      upcoming: upcomingReminders,
      count: upcomingReminders.length,
    },

    finance: financialSummary,

    goals: {
      activeCount: activeGoals.length,
      items: activeGoals,
    },

    habits: {
      activeCount: scheduledHabits.length,
      completedToday: completedHabits,

      pendingToday: scheduledHabits.length - completedHabits,

      completionRate: scheduledHabits.length
        ? Math.round((completedHabits / scheduledHabits.length) * 100)
        : 0,

      items: habitsToday,
    },

    notifications: {
      unreadCount: unreadNotifications,
    },
  };
};
