import { format, formatDistanceToNow, isValid, parseISO } from "date-fns";

export function parseDateSafe(value) {
  if (!value) return null;

  const date = value instanceof Date ? value : parseISO(String(value));
  return isValid(date) ? date : null;
}

export function formatDateSafe(value, pattern, fallback = "") {
  const date = parseDateSafe(value);
  return date ? format(date, pattern) : fallback;
}

export function formatDistanceToNowSafe(value, options, fallback = "") {
  const date = parseDateSafe(value);
  return date ? formatDistanceToNow(date, options) : fallback;
}
