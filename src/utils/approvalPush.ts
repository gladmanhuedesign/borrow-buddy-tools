/**
 * The words of the "request approved" notification and its card, used by the phone app's
 * backend. Pure: no dates library and no time zone, so a pickup day never shifts.
 */

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

/** "Sat 10 Jan" for a "YYYY-MM-DD" date: the day only, never a time. */
export const pickupDay = (date: string): string => {
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return date;
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return `${DAYS[weekday]} ${day} ${MONTHS[month - 1]}`;
};

export const ownerFirstName = (displayName: string | null | undefined): string =>
  displayName?.trim().split(/\s+/)[0] || "The owner";

/** "Sam said yes" / "Hammer drill · pick up Sat 10 Jan". */
export const approvalPushText = (input: {
  ownerName: string | null | undefined;
  toolName: string | null | undefined;
  startDate: string;
}): { title: string; body: string } => ({
  title: `${ownerFirstName(input.ownerName)} said yes`,
  body: `${input.toolName?.trim() || "Your request"} · pick up ${pickupDay(input.startDate)}`,
});

/** A push is sent only to a phone whose latest sign-in was this person's. */
export const phonesToNotify = <T extends { token: string; updated_at: string }>(
  mine: T[],
  othersClaims: { token: string; updated_at: string }[],
): { send: T[]; stale: T[] } => {
  const stale = mine.filter((phone) =>
    othersClaims.some((claim) => claim.token === phone.token && claim.updated_at > phone.updated_at),
  );
  return { send: mine.filter((phone) => !stale.includes(phone)), stale };
};
