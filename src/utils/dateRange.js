import { AppError } from "./appError.js";

export const isValidDateKey = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
};

export const validateTimezone = (timezone = "Asia/Kolkata") => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
    return timezone;
  } catch {
    throw new AppError("Invalid timezone.", 400);
  }
};

const getZonedParts = (date, timezone) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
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

// Convert a local calendar date/time in a timezone into a UTC Date.
export const zonedDateTimeToUtc = (
  dateKey,
  timezone,
  hour = 0,
  minute = 0,
  second = 0,
) => {
  if (!isValidDateKey(dateKey)) {
    throw new AppError("Invalid date. Use YYYY-MM-DD.", 400);
  }

  validateTimezone(timezone);

  const [year, month, day] = dateKey.split("-").map(Number);

  const desired = Date.UTC(year, month - 1, day, hour, minute, second);

  let guess = desired;

  for (let i = 0; i < 4; i++) {
    const parts = getZonedParts(new Date(guess), timezone);

    const represented = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );

    const difference = desired - represented;

    if (difference === 0) break;

    guess += difference;
  }

  return new Date(guess);
};

export const getZonedDayBounds = (dateKey, timezone) => {
  const start = zonedDateTimeToUtc(dateKey, timezone);

  const [year, month, day] = dateKey.split("-").map(Number);
  const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
  const nextKey = nextDay.toISOString().slice(0, 10);

  const end = zonedDateTimeToUtc(nextKey, timezone);

  return { start, end };
};

export const getZonedMonthBounds = (year, month, timezone) => {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new AppError("Invalid year or month.", 400);
  }

  const startKey = `${year}-${String(month).padStart(2, "0")}-01`;

  const nextMonth = new Date(Date.UTC(year, month, 1));
  const endKey = nextMonth.toISOString().slice(0, 10);

  return {
    start: zonedDateTimeToUtc(startKey, timezone),
    end: zonedDateTimeToUtc(endKey, timezone),
  };
};

export const getTodayDateKey = (timezone) => {
  validateTimezone(timezone);

  const parts = getZonedParts(new Date(), timezone);

  return [
    parts.year,
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0"),
  ].join("-");
};
