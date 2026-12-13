const pad = (value: number) => String(value).padStart(2, "0");

/** Local `YYYY-MM-DDTHH:mm`, the format stored in the `due_date` column. */
export const toISODateTime = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;

/** Local `YYYY-MM-DD` for a calendar day, used to group todos by date. */
export const toLocalDayKey = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Parses a stored `YYYY-MM-DDTHH:mm` due date as a local time. */
export function parseDueDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;

  const [, year, month, day, hour, minute] = match;
  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  );
}

const dueDateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const formatDueDate = (date: Date): string =>
  dueDateFormatter.format(date);

/** Formats a stored due date, falling back to the raw value if it is invalid. */
export function formatDueDateValue(value: string): string {
  const date = parseDueDate(value);
  return date ? formatDueDate(date) : value;
}

const dueTimeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** For use when the day is already implied, e.g. `3:45 PM` on the Today tab. */
export const formatDueTime = (date: Date): string =>
  dueTimeFormatter.format(date);

/** Formats a stored due date's time of day, falling back to the raw value. */
export function formatDueTimeValue(value: string): string {
  const date = parseDueDateValue(value);
  return date ? formatDueTime(date) : value;
}

const HOUR_MS = 60 * 60 * 1000;

/**
 * Parses a stored due date, including date-only values such as the column's
 * `date(...)` default, which are treated as 9:00 AM local to match the New Todo
 * screen's default time.
 */
export function parseDueDateValue(value: string): Date | null {
  const date = parseDueDate(value);
  if (date) return date;

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, year, month, day] = match;
  const dateOnly = new Date(Number(year), Number(month) - 1, Number(day), 9, 0);
  return Number.isNaN(dateOnly.getTime()) ? null : dateOnly;
}

/**
 * Whether a stored due date falls before tonight's local midnight. Overdue
 * values count. Returns `false` when the value cannot be parsed.
 */
export function isDueByEndOfToday(
  value: string,
  now: Date = new Date(),
): boolean {
  const due = parseDueDateValue(value);
  if (!due) return false;

  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return due.getTime() < endOfToday.getTime();
}

/**
 * Whether a stored due date falls on or after tomorrow's local midnight.
 * Overdue and due-today values return `false`; values that cannot be parsed
 * return `false` as well.
 */
export function isDueAfterToday(
  value: string,
  now: Date = new Date(),
): boolean {
  const due = parseDueDateValue(value);
  if (!due) return false;

  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return due.getTime() >= endOfToday.getTime();
}

function ordinalSuffix(value: number): string {
  const mod100 = value % 100;
  if (mod100 >= 11 && mod100 <= 13) return "th";

  switch (value % 10) {
    case 1:
      return "st";
    case 2:
      return "nd";
    case 3:
      return "rd";
    default:
      return "th";
  }
}

const dayHeadingFormatter = new Intl.DateTimeFormat(undefined, {
  month: "long",
  day: "numeric",
  year: "numeric",
});

/** e.g. `January 26th, 2027`, for a day heading that groups todos. */
export function formatDayHeading(date: Date): string {
  return dayHeadingFormatter
    .formatToParts(date)
    .map((part) =>
      part.type === "day"
        ? `${part.value}${ordinalSuffix(Number(part.value))}`
        : part.value,
    )
    .join("");
}

/**
 * A human-readable countdown to a stored due date without the leading "due",
 * e.g. `in 25 hours` or `overdue by 3 hours`. Hours are rounded to the nearest
 * whole hour. Returns an empty string when the value cannot be parsed, so
 * callers can skip it.
 */
export function formatTimeUntilDue(
  value: string,
  now: Date = new Date(),
): string {
  const due = parseDueDateValue(value);
  if (!due) return "";

  const diffMs = due.getTime() - now.getTime();
  if (!Number.isFinite(diffMs)) return "";

  const hours = Math.round(Math.abs(diffMs) / HOUR_MS);
  if (!Number.isFinite(hours)) return "";

  if (hours === 0) {
    return diffMs >= 0 ? "in less than 1 hour" : "overdue by less than 1 hour";
  }

  const unit = hours === 1 ? "hour" : "hours";
  return diffMs >= 0 ? `in ${hours} ${unit}` : `overdue by ${hours} ${unit}`;
}

/**
 * A human-readable countdown to a stored due date, e.g. `due in 25 hours` or
 * `overdue by 3 hours`. Returns an empty string when the value cannot be
 * parsed, so callers can skip it.
 */
export function formatHoursUntilDue(
  value: string,
  now: Date = new Date(),
): string {
  const timeLeft = formatTimeUntilDue(value, now);
  if (!timeLeft) return "";
  return timeLeft.startsWith("overdue") ? timeLeft : `due ${timeLeft}`;
}

/**
 * Parses a SQLite `datetime('now')` timestamp, which is UTC without a zone
 * marker (`YYYY-MM-DD HH:MM:SS`).
 */
export function parseDbTimestamp(value: string): Date | null {
  const normalized = value.includes("T") ? value : value.replace(" ", "T");
  const date = new Date(
    normalized.endsWith("Z") ? normalized : `${normalized}Z`,
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

const editedFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
});

const editedWithYearFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

/** e.g. `Edited Nov 23`, including the year when it differs from this one. */
export function formatEditedAt(value: string): string | null {
  const date = parseDbTimestamp(value);
  if (!date) return null;

  const formatter =
    date.getFullYear() === new Date().getFullYear()
      ? editedFormatter
      : editedWithYearFormatter;

  return `Edited ${formatter.format(date)}`;
}
