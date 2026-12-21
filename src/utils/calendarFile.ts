import { addDays, format, parseISO } from "date-fns";

/** "Sat 10 Jan": the pickup day, with no time. */
export const pickupDayLabel = (date: string) =>
  format(parseISO(date), "EEE d MMM");

const escapeText = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");

export interface PickupEvent {
  requestId: string;
  toolName: string;
  ownerName: string;
  /** The request's start date, "YYYY-MM-DD". */
  date: string;
  now?: Date;
}

/** A calendar file with one all-day event on the pickup day: no time and no place. */
export const pickupCalendarFile = ({
  requestId,
  toolName,
  ownerName,
  date,
  now = new Date(),
}: PickupEvent) => {
  const day = parseISO(date);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HasIt//Pickup//EN",
    "BEGIN:VEVENT",
    `UID:${requestId}@hasit`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")}`,
    `DTSTART;VALUE=DATE:${format(day, "yyyyMMdd")}`,
    `DTEND;VALUE=DATE:${format(addDays(day, 1), "yyyyMMdd")}`,
    `SUMMARY:${escapeText(`Pick up ${toolName} from ${ownerName}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
};

/** Call straight from the tap, so the phone still treats it as the user's own action. */
export const downloadTextFile = (
  text: string,
  filename: string,
  type: string,
) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
};
