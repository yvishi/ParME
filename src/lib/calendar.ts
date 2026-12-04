import "server-only";
import { google, googleEnabled } from "./google";
import type { Service } from "./site";

/**
 * Scheduling on the counsellor's own Google Calendar.
 *
 * - Availability: every timed event on the "Booking availability" calendar (GOOGLE_AVAILABILITY_CALENDAR_ID)
 *   is a window parents can book inside. She manages it in the Google Calendar app.
 * - Busy time: anything on her main calendar that is marked "Busy" (including earlier bookings) blocks slots.
 * - Bookings: an event on her main calendar with the parent as a guest and a Google Meet link.
 *   Google emails the invite to the parent and shows it on her calendar.
 */

const API = "https://www.googleapis.com/calendar/v3";
/** Gap kept free before and after anything busy on her calendar. */
export const BUFFER_MIN = 10;

const availabilityCalendar = () => process.env.GOOGLE_AVAILABILITY_CALENDAR_ID;
export const calendarEnabled = () => googleEnabled() && Boolean(availabilityCalendar());

type GEvent = {
  id: string;
  status?: string;
  transparency?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  attendees?: { self?: boolean; responseStatus?: string }[];
  hangoutLink?: string;
  htmlLink?: string;
};

async function listEvents(calendarId: string, from: Date, to: Date): Promise<GEvent[]> {
  const out: GEvent[] = [];
  let pageToken: string | undefined;
  do {
    const params = new URLSearchParams({
      timeMin: from.toISOString(),
      timeMax: to.toISOString(),
      singleEvents: "true", // expand repeating availability into individual windows
      orderBy: "startTime",
      maxResults: "2500",
      ...(pageToken ? { pageToken } : {}),
    });
    const data = await google<{ items: GEvent[]; nextPageToken?: string }>(
      `${API}/calendars/${encodeURIComponent(calendarId)}/events?${params}`,
    );
    out.push(...data.items);
    pageToken = data.nextPageToken;
  } while (pageToken);
  return out;
}

const range = (e: GEvent) => {
  // All-day events count from midnight to midnight in the calendar's zone; Google gives a date only.
  const s = e.start?.dateTime ?? (e.start?.date ? `${e.start.date}T00:00:00+05:30` : undefined);
  const en = e.end?.dateTime ?? (e.end?.date ? `${e.end.date}T00:00:00+05:30` : undefined);
  return s && en ? { start: Date.parse(s), end: Date.parse(en) } : null;
};

/** Open start times (ISO UTC) for a service between two instants. */
export async function availableTimes(service: Service, from: Date, to: Date): Promise<string[]> {
  if (!calendarEnabled()) return demoTimes(service, from, to);

  const pad = BUFFER_MIN * 60_000;
  const [windows, busyEvents] = await Promise.all([
    listEvents(availabilityCalendar()!, from, to),
    listEvents("primary", new Date(from.getTime() - pad), new Date(to.getTime() + pad)),
  ]);

  const busy = busyEvents
    .filter((e) => e.status !== "cancelled" && e.transparency !== "transparent")
    .filter((e) => !e.attendees?.some((a) => a.self && a.responseStatus === "declined"))
    .map(range)
    .filter((r): r is { start: number; end: number } => r !== null)
    .map((r) => ({ start: r.start - pad, end: r.end + pad }));

  const dur = service.durationMin * 60_000;
  const step = (service.durationMin <= 15 ? 15 : 30) * 60_000;
  const times = new Set<string>();

  for (const w of windows) {
    if (w.status === "cancelled" || !w.start?.dateTime) continue; // only timed windows, not all-day events
    const r = range(w)!;
    // Start on a clean :00/:15/:30/:45 boundary inside the window.
    for (let t = Math.ceil(Math.max(r.start, from.getTime()) / step) * step; t + dur <= r.end; t += step) {
      if (t + dur > to.getTime()) break;
      if (busy.some((b) => t < b.end && b.start < t + dur)) continue;
      times.add(new Date(t).toISOString());
    }
  }
  return [...times].sort();
}

export type CalendarBooking = { eventId: string; meetLink: string | null; htmlLink: string | null };

/** Google event ids allow 0-9 and a-v, so a UUID without dashes is a valid, deterministic id. */
const eventIdFor = (bookingId: string) => `parme${bookingId.replace(/-/g, "").toLowerCase()}`;

/**
 * Creates the session on her main calendar with a Meet link and emails the invite to the parent.
 * Idempotent: retrying for the same booking returns the event that already exists.
 */
export async function bookEvent(
  service: Service,
  b: { id: string; startTime: string; endTime: string; name: string; email: string },
): Promise<CalendarBooking> {
  if (!calendarEnabled()) return { eventId: `demo:${b.id}`, meetLink: null, htmlLink: null };

  const id = eventIdFor(b.id);
  const reference = b.id.slice(0, 8).toUpperCase();
  let ev: GEvent;
  try {
    ev = await google<GEvent>(`${API}/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all`, {
      body: {
        id,
        summary: `${service.title} · ${b.name}`,
        // Guests can read the description, so keep the parent's private notes out of it (they go in the email to Priti).
        description: `Parenting Made Easy session.\nJoin with the Google Meet link on this invite.\nReference: ${reference}`,
        start: { dateTime: b.startTime },
        end: { dateTime: b.endTime },
        attendees: [{ email: b.email, displayName: b.name }],
        guestsCanInviteOthers: false,
        guestsCanSeeOtherGuests: false,
        guestsCanModify: false,
        conferenceData: { createRequest: { requestId: b.id, conferenceSolutionKey: { type: "hangoutsMeet" } } },
        reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 30 }] },
        extendedProperties: { private: { bookingId: b.id } },
      },
    });
  } catch (e) {
    if (!String((e as Error).message).startsWith("Google 409")) throw e;
    ev = await google<GEvent>(`${API}/calendars/primary/events/${id}`); // already created by an earlier attempt
  }

  // The Meet link is usually ready immediately; give it one more look if not.
  if (!ev.hangoutLink) {
    await new Promise((r) => setTimeout(r, 1500));
    ev = await google<GEvent>(`${API}/calendars/primary/events/${id}`);
  }
  return { eventId: ev.id, meetLink: ev.hangoutLink ?? null, htmlLink: ev.htmlLink ?? null };
}

/** Deletes a session (rollback when the payment can't be captured). Google emails the parent a cancellation. */
export async function cancelCalendarEvent(eventId: string): Promise<void> {
  if (!calendarEnabled() || eventId.startsWith("demo:")) return;
  try {
    await google(`${API}/calendars/primary/events/${eventId}?sendUpdates=all`, { method: "DELETE" });
  } catch (e) {
    const m = String((e as Error).message);
    if (m.startsWith("Google 404") || m.startsWith("Google 410")) return; // already gone
    throw e;
  }
}

// ---------- Demo availability (no Google account connected) ----------
// Mon–Sat, 10:00–17:00 IST with a lunch break, a few slots knocked out so it looks realistic.
function demoTimes(service: Service, from: Date, to: Date): string[] {
  const out: string[] = [];
  const IST = 5.5 * 3600_000;
  const step = (service.durationMin <= 15 ? 15 : 30) * 60_000;
  const startDay = Math.floor((from.getTime() + IST) / 86400_000) * 86400_000 - IST;
  for (let d = startDay; d < to.getTime(); d += 86400_000) {
    if (new Date(d + IST).getUTCDay() === 0) continue; // Sunday off
    for (let t = d + 10 * 3600_000; t + service.durationMin * 60_000 <= d + 17 * 3600_000; t += step) {
      const h = new Date(t + IST).getUTCHours();
      if (h === 13) continue; // lunch
      if (((Math.floor(t / step) * 2654435761) >>> 0) % 4 === 0) continue;
      if (t > from.getTime() && t < to.getTime()) out.push(new Date(t).toISOString());
    }
  }
  return out;
}
