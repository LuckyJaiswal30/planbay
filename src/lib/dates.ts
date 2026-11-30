/** A calendar day in local time, written as YYYY-MM-DD. Times of day are minutes after midnight. */
export type IsoDate = string;

const LOCALE = "en-GB";
const DAY_MS = 86_400_000;
const pad = (n: number) => String(n).padStart(2, "0");

export const toIso = (d: Date): IsoDate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function fromIso(date: IsoDate) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const today = () => toIso(new Date());

export function addDays(date: IsoDate, days: number): IsoDate {
  const d = fromIso(date);
  d.setDate(d.getDate() + days);
  return toIso(d);
}

export const daysBetween = (from: IsoDate, to: IsoDate) => Math.round((fromIso(to).getTime() - fromIso(from).getTime()) / DAY_MS);

/** 0 is Sunday, 1 is Monday. */
export const weekday = (date: IsoDate) => fromIso(date).getDay();

export const startOfWeek = (date: IsoDate, startsOn = 1) => addDays(date, -((weekday(date) - startsOn + 7) % 7));

export const weekDays = (date: IsoDate, startsOn = 1, count = 7) => Array.from({ length: count }, (_, i) => addDays(startOfWeek(date, startsOn), i));

export const isWeekend = (date: IsoDate) => weekday(date) === 0 || weekday(date) === 6;

export function minutesNow(now = new Date()) {
  return now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
}

export function formatTime(minutes: number) {
  const m = Math.round(minutes);
  return `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
}

export function parseTime(value: string) {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function formatHours(minutes: number) {
  const h = minutes / 60;
  return `${Number.isInteger(h) ? h : h.toFixed(1)}h`;
}

export function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return [s / 3600, (s % 3600) / 60, s % 60].map((v) => pad(Math.floor(v))).join(":");
}

export const formatDate = (date: IsoDate | Date, options: Intl.DateTimeFormatOptions) => (typeof date === "string" ? fromIso(date) : date).toLocaleDateString(LOCALE, options);

export const shortDate = (date: IsoDate) => formatDate(date, { day: "numeric", month: "short" });

export function relativeDay(date: IsoDate, base = today()) {
  const diff = daysBetween(base, date);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  if (diff < 0) return `${-diff} days ago`;
  if (diff < 7) return formatDate(date, { weekday: "long" });
  return shortDate(date);
}

export function dueLabel(date: IsoDate | null, done = false, base = today()) {
  if (!date) return "No date";
  if (done) return shortDate(date);
  const diff = daysBetween(base, date);
  if (diff < 0) return diff === -1 ? "1 day late" : `${-diff} days late`;
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff < 7) return `In ${diff} days`;
  return shortDate(date);
}

export function timeAgo(stamp: string, now = Date.now()) {
  const s = Math.max(0, (now - new Date(stamp).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86_400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

export function greeting(hour = new Date().getHours()) {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** The first day of the month that `date` falls in. */
export const startOfMonth = (date: IsoDate) => `${date.slice(0, 8)}01`;

export const addMonths = (date: IsoDate, months: number) => {
  const d = fromIso(startOfMonth(date));
  d.setMonth(d.getMonth() + months);
  return toIso(d);
};

/** Every day shown on a month calendar: whole weeks from the week the month starts in to the week it ends in. */
export function monthGrid(date: IsoDate, startsOn = 1) {
  const first = startOfMonth(date);
  const last = addDays(addMonths(first, 1), -1);
  const start = startOfWeek(first, startsOn);
  const weeks = Math.ceil((daysBetween(start, last) + 1) / 7);
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
}
