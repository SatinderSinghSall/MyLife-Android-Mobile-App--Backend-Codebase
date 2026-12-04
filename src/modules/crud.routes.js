import { Router } from "express";
import { createCrudRouter } from "../utils/createCrudRouter.js";
import { protect } from "../middleware/auth.middleware.js";

import Task from "./tasks/task.model.js";
import Reminder from "./reminders/reminder.model.js";
import Event from "./events/event.model.js";
import Category from "./categories/category.model.js";
import Transaction from "./transactions/transaction.model.js";
import Note from "./notes/note.model.js";
import JournalEntry from "./journal/journal.model.js";
import Goal from "./goals/goal.model.js";
import Habit from "./habits/habit.model.js";

import {
  taskCreateSchema,
  taskUpdateSchema,
  reminderCreateSchema,
  reminderUpdateSchema,
  eventCreateSchema,
  eventUpdateSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  transactionCreateSchema,
  transactionUpdateSchema,
  noteCreateSchema,
  noteUpdateSchema,
  journalCreateSchema,
  journalUpdateSchema,
  goalCreateSchema,
  goalUpdateSchema,
  habitCreateSchema,
  habitUpdateSchema,
} from "./crud.schemas.js";

const router = Router();

router.use(protect);

router.use(
  "/tasks",
  createCrudRouter({
    model: Task,
    createSchema: taskCreateSchema,
    updateSchema: taskUpdateSchema,
    searchFields: ["title", "description"],
    filterFields: ["status", "priority"],
    sortFields: ["createdAt", "updatedAt", "dueDate", "title", "priority"],
    defaultSort: "-createdAt",
    dateField: "dueDate",
  }),
);

router.use(
  "/reminders",
  createCrudRouter({
    model: Reminder,
    createSchema: reminderCreateSchema,
    updateSchema: reminderUpdateSchema,
    searchFields: ["title", "description"],
    filterFields: ["status", "repeat"],
    sortFields: ["createdAt", "updatedAt", "remindAt", "title"],
    defaultSort: "remindAt",
    dateField: "remindAt",
  }),
);

router.use(
  "/events",
  createCrudRouter({
    model: Event,
    createSchema: eventCreateSchema,
    updateSchema: eventUpdateSchema,
    searchFields: ["title", "description", "location"],
    filterFields: ["allDay", "repeat"],
    sortFields: ["createdAt", "updatedAt", "startAt", "endAt", "title"],
    defaultSort: "startAt",
    dateField: "startAt",
  }),
);

router.use(
  "/categories",
  createCrudRouter({
    model: Category,
    createSchema: categoryCreateSchema,
    updateSchema: categoryUpdateSchema,
    searchFields: ["name"],
    filterFields: ["type", "isArchived"],
    sortFields: ["createdAt", "updatedAt", "name"],
    defaultSort: "name",
  }),
);

router.use(
  "/transactions",
  createCrudRouter({
    model: Transaction,
    createSchema: transactionCreateSchema,
    updateSchema: transactionUpdateSchema,
    searchFields: ["title", "note"],
    filterFields: ["type", "paymentMethod", "categoryId"],
    sortFields: ["createdAt", "updatedAt", "date", "amountPaise"],
    defaultSort: "-date",
    dateField: "date",
  }),
);

router.use(
  "/notes",
  createCrudRouter({
    model: Note,
    createSchema: noteCreateSchema,
    updateSchema: noteUpdateSchema,
    searchFields: ["title", "content"],
    filterFields: ["isPinned", "isArchived"],
    sortFields: ["createdAt", "updatedAt", "title"],
    defaultSort: "-updatedAt",
  }),
);

router.use(
  "/journal",
  createCrudRouter({
    model: JournalEntry,
    createSchema: journalCreateSchema,
    updateSchema: journalUpdateSchema,
    searchFields: ["title", "content"],
    filterFields: ["mood"],
    sortFields: ["createdAt", "updatedAt", "entryDate"],
    defaultSort: "-entryDate",
    dateField: "entryDate",
  }),
);

router.use(
  "/goals",
  createCrudRouter({
    model: Goal,
    createSchema: goalCreateSchema,
    updateSchema: goalUpdateSchema,
    searchFields: ["title", "description", "category"],
    filterFields: ["status", "category"],
    sortFields: ["createdAt", "updatedAt", "targetDate", "title", "progress"],
    defaultSort: "-createdAt",
    dateField: "targetDate",
  }),
);

router.use(
  "/habits",
  createCrudRouter({
    model: Habit,
    createSchema: habitCreateSchema,
    updateSchema: habitUpdateSchema,
    searchFields: ["title", "description"],
    filterFields: ["frequency", "isArchived"],
    sortFields: ["createdAt", "updatedAt", "title", "startDate"],
    defaultSort: "-createdAt",
  }),
);

export default router;
