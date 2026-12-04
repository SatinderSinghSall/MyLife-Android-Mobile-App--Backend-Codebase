import { zonedDateTimeToUtc, validateTimezone } from "./dateRange.js";
import { AppError } from "./appError.js";

const getLocalParts = (date, timezone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  return Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
};

const dateKey = (year, month, day) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const daysInMonth = (year, month) =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

export const getNextReminderDate = (currentDate, repeat, timezone) => {
  validateTimezone(timezone);

  if (repeat === "none") return null;

  const parts = getLocalParts(currentDate, timezone);

  let { year, month, day } = parts;

  if (repeat === "daily") {
    const next = new Date(Date.UTC(year, month - 1, day + 1));
    year = next.getUTCFullYear();
    month = next.getUTCMonth() + 1;
    day = next.getUTCDate();
  } else if (repeat === "weekly") {
    const next = new Date(Date.UTC(year, month - 1, day + 7));
    year = next.getUTCFullYear();
    month = next.getUTCMonth() + 1;
    day = next.getUTCDate();
  } else if (repeat === "monthly") {
    month += 1;

    if (month > 12) {
      month = 1;
      year += 1;
    }

    day = Math.min(day, daysInMonth(year, month));
  } else if (repeat === "yearly") {
    year += 1;
    day = Math.min(day, daysInMonth(year, month));
  } else {
    throw new AppError("Unsupported reminder recurrence.", 400);
  }

  const nextKey = dateKey(year, month, day);

  return zonedDateTimeToUtc(
    nextKey,
    timezone,
    parts.hour,
    parts.minute,
    parts.second,
  );
};
