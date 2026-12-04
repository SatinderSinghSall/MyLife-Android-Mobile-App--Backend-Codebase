import mongoose from "mongoose";

import Reminder from "../modules/reminders/reminder.model.js";
import Notification from "../modules/notifications/notification.model.js";
import { getNextReminderDate } from "../utils/recurrence.js";

const BATCH_SIZE = 50;
const LOCK_TIMEOUT_MS = 5 * 60 * 1000;

let schedulerTimer = null;
let isRunning = false;

const processReminder = async (reminder) => {
  const occurrenceKey = `reminder:${reminder._id}:${reminder.remindAt.toISOString()}`;

  try {
    await Notification.updateOne(
      { dedupeKey: occurrenceKey },
      {
        $setOnInsert: {
          userId: reminder.userId,
          title: reminder.title,
          message: reminder.description || reminder.title,
          type: "reminder",
          relatedEntityType: "reminder",
          relatedEntityId: reminder._id,
          dedupeKey: occurrenceKey,
        },
      },
      { upsert: true },
    );

    const now = new Date();

    if (reminder.repeat === "none") {
      await Reminder.updateOne(
        {
          _id: reminder._id,
          processingAt: reminder.processingAt,
        },
        {
          $set: {
            status: "sent",
            lastSentAt: now,
            processingAt: null,
          },
        },
      );

      return;
    }

    const nextDate = getNextReminderDate(
      reminder.remindAt,
      reminder.repeat,
      reminder.timezone,
    );

    await Reminder.updateOne(
      {
        _id: reminder._id,
        processingAt: reminder.processingAt,
      },
      {
        $set: {
          remindAt: nextDate,
          lastSentAt: now,
          processingAt: null,
          status: "scheduled",
        },
      },
    );
  } catch (error) {
    // Release the processing lock so the reminder can retry.
    await Reminder.updateOne(
      {
        _id: reminder._id,
        processingAt: reminder.processingAt,
      },
      {
        $set: {
          processingAt: null,
        },
      },
    );

    throw error;
  }
};

export const runReminderScheduler = async () => {
  if (isRunning) return;

  isRunning = true;

  try {
    const now = new Date();
    const staleLock = new Date(now.getTime() - LOCK_TIMEOUT_MS);

    for (let index = 0; index < BATCH_SIZE; index++) {
      // Claim one due reminder atomically.
      const reminder = await Reminder.findOneAndUpdate(
        {
          status: "scheduled",
          remindAt: { $lte: now },
          $or: [
            { processingAt: null },
            { processingAt: { $exists: false } },
            { processingAt: { $lt: staleLock } },
          ],
        },
        {
          $set: {
            processingAt: now,
          },
        },
        {
          new: true,
          sort: { remindAt: 1 },
        },
      ).lean();

      if (!reminder) break;

      try {
        await processReminder(reminder);
      } catch (error) {
        console.error(
          `Reminder processing failed (${reminder._id}):`,
          error.message,
        );
      }
    }
  } finally {
    isRunning = false;
  }
};

export const startReminderScheduler = () => {
  if (schedulerTimer) return;

  console.info("Reminder scheduler started.");

  // Process due reminders immediately at startup.
  runReminderScheduler().catch((error) => {
    console.error("Reminder scheduler error:", error);
  });

  schedulerTimer = setInterval(() => {
    runReminderScheduler().catch((error) => {
      console.error("Reminder scheduler error:", error);
    });
  }, 60 * 1000);

  schedulerTimer.unref?.();
};

export const stopReminderScheduler = () => {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }

  console.info("Reminder scheduler stopped.");
};
