const two = (n: number) => String(n).padStart(2, "0");
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The calendar day a person picked, as "YYYY-MM-DD", in their own time zone. */
export const dayKey = (date: Date) => `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

/** "Sat 10 Jan" for a "YYYY-MM-DD" day: the day only, never a time. */
export function pickupDay(day: string): string {
  const [year = NaN, month = NaN, date = NaN] = day.slice(0, 10).split("-").map(Number);
  if (!year || !month || !date) return day;
  return `${DAYS[new Date(Date.UTC(year, month - 1, date)).getUTCDay()]} ${date} ${MONTHS[month - 1]}`;
}

export const firstName = (name: string) => name.trim().split(/\s+/)[0] || "The owner";

/** What is wrong with the chosen days, or null when they can be sent. */
export function datesProblem(start: Date, end: Date, today = new Date()): string | null {
  if (dayKey(start) < dayKey(today)) return "The first day can't be in the past";
  if (dayKey(end) < dayKey(start)) return "The last day can't be before the first day";
  return null;
}
