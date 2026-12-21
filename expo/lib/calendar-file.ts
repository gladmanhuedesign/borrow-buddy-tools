const two = (n: number) => String(n).padStart(2, "0");
const compact = (date: Date) => `${date.getUTCFullYear()}${two(date.getUTCMonth() + 1)}${two(date.getUTCDate())}`;
const escapeText = (text: string) => text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** A calendar file with one all-day event on the pickup day: no time and no place. Same as the website's. */
export function pickupCalendarFile(event: { requestId: string; toolName: string; ownerName: string; date: string; now?: Date }): string {
  const [year = 1970, month = 1, day = 1] = event.date.slice(0, 10).split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, day));
  const end = new Date(Date.UTC(year, month - 1, day + 1));
  const now = event.now ?? new Date();
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HasIt//Pickup//EN",
    "BEGIN:VEVENT",
    `UID:${event.requestId}@hasit`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`,
    `DTSTART;VALUE=DATE:${compact(start)}`,
    `DTEND;VALUE=DATE:${compact(end)}`,
    `SUMMARY:${escapeText(`Pick up ${event.toolName} from ${event.ownerName}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
