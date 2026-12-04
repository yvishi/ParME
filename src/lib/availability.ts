import "server-only";
import { calendarEnabled } from "./calendar";
import { google } from "./google";

/**
 * What the admin page reads and writes. Everything lives in her Google Calendar, so the booking code
 * (calendar.ts) needs no changes and anything she edits in the Google Calendar app keeps working too.
 *
 * - Weekly hours: repeating weekly events on the "Booking availability" calendar, tagged parmeAdmin=weekly.
 * - Extra open times: one-off events on that calendar (tagged parmeAdmin=extra when made here).
 * - Time off: all-day busy events on her main calendar, tagged parmeAdmin=timeoff. Busy time already blocks slots.
 */

const API = "https://www.googleapis.com/calendar/v3";
export const TZ = "Asia/Kolkata";
const TAG = "parmeAdmin";

export const DAYS = [
  { code: "MO", label: "Monday" },
  { code: "TU", label: "Tuesday" },
  { code: "WE", label: "Wednesday" },
  { code: "TH", label: "Thursday" },
  { code: "FR", label: "Friday" },
  { code: "SA", label: "Saturday" },
  { code: "SU", label: "Sunday" },
] as const;
export type DayCode = (typeof DAYS)[number]["code"];
export type Range = { start: string; end: string }; // "HH:MM", 24h, IST
export type Weekly = Record<DayCode, Range[]>;
export type OpenTime = { id: string; date: string; start: string; end: string; recurring: boolean };
export type TimeOff = { id: string; from: string; to: string; note: string };

type GEvent = {
  id: string;
  status?: string;
  summary?: string;
  recurringEventId?: string;
  recurrence?: string[];
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: { private?: Record<string, string> };
};

const availabilityCalendar = () => encodeURIComponent(process.env.GOOGLE_AVAILABILITY_CALENDAR_ID ?? "");
export const availabilityReady = calendarEnabled;

// ---------- Date helpers (all in IST) ----------

const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const hm = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
export const todayIST = () => ymd.format(new Date());
const dateOf = (iso: string) => ymd.format(new Date(iso));
const timeOf = (iso: string) => hm.format(new Date(iso));
const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const weekdayIndex = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7; // Monday = 0

/** The first date on or after today that falls on this weekday. */
const nextDate = (code: DayCode) => {
  const today = todayIST();
  const want = DAYS.findIndex((d) => d.code === code);
  return addDays(today, (want - weekdayIndex(today) + 7) % 7);
};

async function list(calendar: string, params: Record<string, string>): Promise<GEvent[]> {
  const out: GEvent[] = [];
  let pageToken: string | undefined;
  do {
    const q = new URLSearchParams({ maxResults: "2500", ...params, ...(pageToken ? { pageToken } : {}) });
    const data = await google<{ items: GEvent[]; nextPageToken?: string }>(`${API}/calendars/${calendar}/events?${q}`);
    out.push(...data.items);
    pageToken = data.nextPageToken;
  } while (pageToken);
  return out.filter((e) => e.status !== "cancelled");
}

// ---------- Weekly hours ----------

async function weeklyEvents() {
  return list(availabilityCalendar(), { privateExtendedProperty: `${TAG}=weekly`, singleEvents: "false" });
}

export async function getWeeklyHours(): Promise<Weekly> {
  const weekly = Object.fromEntries(DAYS.map((d) => [d.code, [] as Range[]])) as Weekly;
  for (const e of await weeklyEvents()) {
    const day = e.recurrence?.join(";").match(/BYDAY=([A-Z]{2})/)?.[1] as DayCode | undefined;
    if (!day || !weekly[day] || !e.start?.dateTime || !e.end?.dateTime) continue;
    weekly[day].push({ start: timeOf(e.start.dateTime), end: timeOf(e.end.dateTime) });
  }
  for (const d of DAYS) weekly[d.code].sort((a, b) => a.start.localeCompare(b.start));
  return weekly;
}

/** Replaces her weekly hours. New events are made first, so a failure part-way never leaves her with no hours. */
export async function saveWeeklyHours(weekly: Weekly) {
  const old = await weeklyEvents();
  for (const d of DAYS) {
    const date = nextDate(d.code);
    for (const r of weekly[d.code]) {
      await google(`${API}/calendars/${availabilityCalendar()}/events`, {
        body: {
          summary: "Open for bookings",
          description: "Set from the website's availability page. Parents can book inside this time.",
          start: { dateTime: `${date}T${r.start}:00`, timeZone: TZ },
          end: { dateTime: `${date}T${r.end}:00`, timeZone: TZ },
          recurrence: [`RRULE:FREQ=WEEKLY;BYDAY=${d.code}`],
          transparency: "transparent",
          reminders: { useDefault: false, overrides: [] },
          extendedProperties: { private: { [TAG]: "weekly" } },
        },
      });
    }
  }
  for (const e of old) await deleteEvent(availabilityCalendar(), e.id);
}

// ---------- Extra (one-off) open times ----------

/** Open times in the next few weeks that aren't part of her weekly hours, e.g. added for one Saturday. */
export async function getOpenTimes(days = 60): Promise<OpenTime[]> {
  const weeklyIds = new Set((await weeklyEvents()).map((e) => e.id));
  const now = new Date();
  const events = await list(availabilityCalendar(), {
    singleEvents: "true",
    orderBy: "startTime",
    timeMin: now.toISOString(),
    timeMax: new Date(now.getTime() + days * 86_400_000).toISOString(),
  });
  return events
    .filter((e) => e.start?.dateTime && e.end?.dateTime && !(e.recurringEventId && weeklyIds.has(e.recurringEventId)))
    .map((e) => ({
      id: e.id,
      date: dateOf(e.start!.dateTime!),
      start: timeOf(e.start!.dateTime!),
      end: timeOf(e.end!.dateTime!),
      recurring: Boolean(e.recurringEventId),
    }));
}

export async function addOpenTime(date: string, r: Range) {
  await google(`${API}/calendars/${availabilityCalendar()}/events`, {
    body: {
      summary: "Open for bookings (one-off)",
      description: "Set from the website's availability page.",
      start: { dateTime: `${date}T${r.start}:00`, timeZone: TZ },
      end: { dateTime: `${date}T${r.end}:00`, timeZone: TZ },
      transparency: "transparent",
      reminders: { useDefault: false, overrides: [] },
      extendedProperties: { private: { [TAG]: "extra" } },
    },
  });
}

/** Only ever deletes from the availability calendar, so it can't touch her sessions or personal events. */
export const removeOpenTime = (id: string) => deleteEvent(availabilityCalendar(), id);

// ---------- Time off ----------

export async function getTimeOff(): Promise<TimeOff[]> {
  const events = await list("primary", {
    privateExtendedProperty: `${TAG}=timeoff`,
    singleEvents: "true",
    orderBy: "startTime",
    timeMin: new Date(Date.parse(`${todayIST()}T00:00:00+05:30`)).toISOString(),
  });
  return events
    .filter((e) => e.start?.date && e.end?.date)
    .map((e) => ({
      id: e.id,
      from: e.start!.date!,
      to: addDays(e.end!.date!, -1), // Google's end date is exclusive
      note: e.summary?.replace(/^Time off – no bookings( · )?/, "") ?? "",
    }));
}

export async function addTimeOff(from: string, to: string, note: string) {
  await google(`${API}/calendars/primary/events`, {
    body: {
      summary: `Time off – no bookings${note ? ` · ${note}` : ""}`,
      description: "Set from the website's availability page. Parents can't book on these days.",
      start: { date: from },
      end: { date: addDays(to, 1) },
      transparency: "opaque", // busy, so the booking page skips these days
      reminders: { useDefault: false, overrides: [] },
      extendedProperties: { private: { [TAG]: "timeoff" } },
    },
  });
}

/** Checks the tag first: this deletes from her main calendar, so it must only remove time off made here. */
export async function removeTimeOff(id: string) {
  const e = await google<GEvent>(`${API}/calendars/primary/events/${encodeURIComponent(id)}`);
  if (e.extendedProperties?.private?.[TAG] !== "timeoff") throw new Error("Not a time-off entry");
  await deleteEvent("primary", id);
}

async function deleteEvent(calendar: string, id: string) {
  try {
    await google(`${API}/calendars/${calendar}/events/${encodeURIComponent(id)}?sendUpdates=none`, { method: "DELETE" });
  } catch (e) {
    const m = String((e as Error).message);
    if (m.startsWith("Google 404") || m.startsWith("Google 410")) return; // already gone
    throw e;
  }
}
