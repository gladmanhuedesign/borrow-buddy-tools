const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Dec 19" for a date a number of days from today. */
export function shortDate(daysFromToday: number, now = new Date()): string {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysFromToday);
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

/** "Thursday, Dec 17", the kicker above a page title. */
export function todayKicker(now = new Date()): string {
  return `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}`;
}
