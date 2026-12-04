import mongoose from "mongoose";

import Transaction from "./transaction.model.js";
import { AppError } from "../../utils/appError.js";

import {
  getZonedMonthBounds,
  zonedDateTimeToUtc,
  validateTimezone,
  isValidDateKey,
} from "../../utils/dateRange.js";

const toRupees = (paise) => Number((paise / 100).toFixed(2));

const validateRange = (from, to) => {
  if (!isValidDateKey(from) || !isValidDateKey(to)) {
    throw new AppError("Invalid date range. Use YYYY-MM-DD.", 400);
  }

  if (from > to) {
    throw new AppError("'from' must be before or equal to 'to'.", 400);
  }

  const days =
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) /
    86400000;

  if (days > 366) {
    throw new AppError("Date range cannot exceed 366 days.", 400);
  }
};

const makeMatch = (userId, start, end, type) => ({
  userId: new mongoose.Types.ObjectId(userId),
  date: {
    $gte: start,
    $lt: end,
  },
  ...(type ? { type } : {}),
});

const getNextDateKey = (dateKey) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));

  return nextDay.toISOString().slice(0, 10);
};

const getCurrentMonth = (timezone) => {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);

  const values = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );

  return values;
};

const getTotals = async (userId, start, end) => {
  const result = await Transaction.aggregate([
    {
      $match: makeMatch(userId, start, end),
    },
    {
      $group: {
        _id: "$type",
        totalPaise: {
          $sum: "$amountPaise",
        },
        count: {
          $sum: 1,
        },
      },
    },
  ]);

  const income = result.find((item) => item._id === "income");

  const expense = result.find((item) => item._id === "expense");

  const incomePaise = income?.totalPaise || 0;
  const expensePaise = expense?.totalPaise || 0;

  return {
    currency: "INR",

    income: toRupees(incomePaise),

    expense: toRupees(expensePaise),

    balance: toRupees(incomePaise - expensePaise),

    incomeCount: income?.count || 0,

    expenseCount: expense?.count || 0,

    totalTransactions: (income?.count || 0) + (expense?.count || 0),
  };
};

// FINANCIAL SUMMARY

export const getFinancialSummary = async (userId, query = {}) => {
  const timezone = validateTimezone(query.timezone || "Asia/Kolkata");

  let start;
  let end;
  let from;
  let to;

  if (query.from || query.to) {
    if (!query.from || !query.to) {
      throw new AppError("Both from and to dates are required.", 400);
    }

    validateRange(query.from, query.to);

    start = zonedDateTimeToUtc(query.from, timezone);

    end = zonedDateTimeToUtc(getNextDateKey(query.to), timezone);

    from = query.from;
    to = query.to;
  } else {
    const current = getCurrentMonth(timezone);

    const bounds = getZonedMonthBounds(current.year, current.month, timezone);

    start = bounds.start;
    end = bounds.end;

    from = `${current.year}-` + `${String(current.month).padStart(2, "0")}-01`;

    to = null;
  }

  const totals = await getTotals(userId, start, end);

  return {
    period: {
      from,
      to,
      timezone,
    },
    ...totals,
  };
};

// MONTHLY FINANCIAL REPORT

export const getMonthlyFinancialReport = async (userId, query = {}) => {
  const timezone = validateTimezone(query.timezone || "Asia/Kolkata");

  const year = query.year || getCurrentMonth(timezone).year;

  const start = zonedDateTimeToUtc(`${year}-01-01`, timezone);

  const end = zonedDateTimeToUtc(`${year + 1}-01-01`, timezone);

  const rows = await Transaction.aggregate([
    {
      $match: makeMatch(userId, start, end),
    },
    {
      $group: {
        _id: {
          month: {
            $month: {
              date: "$date",
              timezone,
            },
          },
          type: "$type",
        },
        totalPaise: {
          $sum: "$amountPaise",
        },
        count: {
          $sum: 1,
        },
      },
    },
  ]);

  const months = Array.from({ length: 12 }, (_, index) => ({
    month: index + 1,
    income: 0,
    expense: 0,
    balance: 0,
    incomeCount: 0,
    expenseCount: 0,
  }));

  for (const row of rows) {
    const month = months[row._id.month - 1];

    if (!month) continue;

    if (row._id.type === "income") {
      month.income = toRupees(row.totalPaise);

      month.incomeCount = row.count;
    } else if (row._id.type === "expense") {
      month.expense = toRupees(row.totalPaise);

      month.expenseCount = row.count;
    }
  }

  for (const month of months) {
    month.balance = Number((month.income - month.expense).toFixed(2));
  }

  const totalIncome = months.reduce((sum, item) => sum + item.income, 0);

  const totalExpense = months.reduce((sum, item) => sum + item.expense, 0);

  return {
    year,
    currency: "INR",
    months,
    totals: {
      income: Number(totalIncome.toFixed(2)),
      expense: Number(totalExpense.toFixed(2)),
      balance: Number((totalIncome - totalExpense).toFixed(2)),
    },
  };
};

// CATEGORY BREAKDOWN

export const getCategoryBreakdown = async (userId, query = {}) => {
  const timezone = validateTimezone(query.timezone || "Asia/Kolkata");

  let start;
  let end;

  if (query.from || query.to) {
    if (!query.from || !query.to) {
      throw new AppError("Both from and to dates are required.", 400);
    }

    validateRange(query.from, query.to);

    start = zonedDateTimeToUtc(query.from, timezone);

    end = zonedDateTimeToUtc(getNextDateKey(query.to), timezone);
  } else {
    const current = getCurrentMonth(timezone);

    const bounds = getZonedMonthBounds(current.year, current.month, timezone);

    start = bounds.start;
    end = bounds.end;
  }

  const userObjectId = new mongoose.Types.ObjectId(userId);

  const transactionType = query.type || "expense";

  const rows = await Transaction.aggregate([
    {
      $match: makeMatch(userId, start, end, transactionType),
    },
    {
      $lookup: {
        from: "categories",

        let: {
          categoryId: "$categoryId",
        },

        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  {
                    $eq: ["$_id", "$$categoryId"],
                  },
                  {
                    $eq: ["$userId", userObjectId],
                  },
                  {
                    $eq: ["$type", transactionType],
                  },
                ],
              },
            },
          },
          {
            $project: {
              name: 1,
              icon: 1,
              color: 1,
            },
          },
        ],

        as: "category",
      },
    },
    {
      $unwind: {
        path: "$category",
        preserveNullAndEmptyArrays: true,
      },
    },
    {
      $group: {
        _id: {
          categoryId: "$categoryId",

          name: {
            $ifNull: ["$category.name", "Uncategorised"],
          },

          icon: {
            $ifNull: ["$category.icon", "category"],
          },

          color: {
            $ifNull: ["$category.color", "#808080"],
          },
        },

        totalPaise: {
          $sum: "$amountPaise",
        },

        count: {
          $sum: 1,
        },
      },
    },
    {
      $sort: {
        totalPaise: -1,
      },
    },
  ]);

  const totalPaise = rows.reduce((sum, row) => sum + row.totalPaise, 0);

  return {
    type: transactionType,
    currency: "INR",
    total: toRupees(totalPaise),

    categories: rows.map((row) => ({
      categoryId: row._id.categoryId,
      name: row._id.name,
      icon: row._id.icon,
      color: row._id.color,

      amount: toRupees(row.totalPaise),

      count: row.count,

      percentage: totalPaise
        ? Number(((row.totalPaise / totalPaise) * 100).toFixed(2))
        : 0,
    })),
  };
};

// DAILY FINANCIAL TREND

export const getFinancialTrend = async (userId, query) => {
  const timezone = validateTimezone(query.timezone || "Asia/Kolkata");

  validateRange(query.from, query.to);

  const start = zonedDateTimeToUtc(query.from, timezone);

  const end = zonedDateTimeToUtc(getNextDateKey(query.to), timezone);

  const rows = await Transaction.aggregate([
    {
      $match: makeMatch(userId, start, end, query.type),
    },
    {
      $group: {
        _id: {
          date: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$date",
              timezone,
            },
          },

          type: "$type",
        },

        totalPaise: {
          $sum: "$amountPaise",
        },
      },
    },
    {
      $sort: {
        "_id.date": 1,
      },
    },
  ]);

  return {
    from: query.from,
    to: query.to,
    timezone,
    currency: "INR",

    entries: rows.map((row) => ({
      date: row._id.date,
      type: row._id.type,
      amount: toRupees(row.totalPaise),
    })),
  };
};
