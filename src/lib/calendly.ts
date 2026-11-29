import "server-only";
import type { Service } from "./site";

const API = "https://api.calendly.com";

export const calendlyEnabled = () => Boolean(process.env.CALENDLY_TOKEN);

function eventTypeUri(service: Service) {
  const uri = service.calendlyEnv ? process.env[service.calendlyEnv] : undefined;
  if (!uri) throw new Error(`Missing Calendly event type URI (${service.calendlyEnv}) for "${service.id}"`);
  return uri;
}

async function calendly<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path.startsWith("https://") ? path : API + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.CALENDLY_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Calendly ${res.status} on ${path}: ${body.slice(0, 500)}`);
  }
  return res.json() as Promise<T>;
}

/** Open start times (ISO UTC) for a service between two instants. Calendly caps the range at 31 days. */
export async function availableTimes(service: Service, from: Date, to: Date): Promise<string[]> {
  if (!calendlyEnabled()) return demoTimes(from, to);
  const params = new URLSearchParams({
    event_type: eventTypeUri(service),
    start_time: from.toISOString(),
    end_time: to.toISOString(),
  });
  const data = await calendly<{ collection: { status: string; start_time: string; invitees_remaining: number }[] }>(
    `/event_type_available_times?${params}`,
  );
  return data.collection
    .filter((s) => s.status === "available" && s.invitees_remaining > 0)
    .map((s) => new Date(s.start_time).toISOString());
}

export type CreatedInvitee = { uri: string; event: string; cancel_url: string; reschedule_url: string };

export async function bookInvitee(
  service: Service,
  b: { startTime: string; name: string; email: string; timezone: string; phone: string; concern: string },
): Promise<CreatedInvitee> {
  if (!calendlyEnabled()) {
    return { uri: `demo:invitee:${b.startTime}`, event: "demo:event", cancel_url: "", reschedule_url: "" };
  }
  const body: Record<string, unknown> = {
    event_type: eventTypeUri(service),
    start_time: b.startTime,
    invitee: { name: b.name, email: b.email, timezone: b.timezone },
  };
  // Must match the location configured on the Calendly event type, e.g. "google_conference" or "zoom_conference".
  const kind = process.env.CALENDLY_LOCATION_KIND;
  if (kind) body.location = { kind };
  // Optional: the exact text of a question on the Calendly booking form to receive the parent's notes.
  const q = process.env.CALENDLY_NOTES_QUESTION;
  if (q) body.questions_and_answers = [{ question: q, answer: `${b.concern}\nPhone: ${b.phone}`.trim(), position: 0 }];

  const data = await calendly<{ resource: CreatedInvitee }>("/invitees", { method: "POST", body: JSON.stringify(body) });
  return data.resource;
}

/** Cancels a scheduled event (rollback when the payment can't be captured). Calendly emails the invitee. */
export async function cancelEvent(eventUri: string, reason: string): Promise<void> {
  if (!calendlyEnabled() || eventUri.startsWith("demo:")) return;
  await calendly(`${eventUri}/cancellation`, { method: "POST", body: JSON.stringify({ reason }) });
}

// ---------- Demo availability (no Calendly token configured) ----------
// Weekdays and Saturday, 10:00–17:00 IST on the hour, with a few slots knocked out so it looks realistic.
function demoTimes(from: Date, to: Date): string[] {
  const out: string[] = [];
  const IST = 5.5 * 3600_000;
  const startDay = new Date(Math.floor((from.getTime() + IST) / 86400_000) * 86400_000 - IST);
  for (let d = startDay.getTime(); d < to.getTime(); d += 86400_000) {
    const dow = new Date(d + IST).getUTCDay();
    if (dow === 0) continue; // Sunday off
    for (let h = 10; h <= 17; h++) {
      if (h === 13) continue; // lunch
      const t = d + h * 3600_000;
      const seed = (Math.floor(t / 3600_000) * 2654435761) >>> 0;
      if (seed % 5 === 0) continue;
      if (t > from.getTime() && t < to.getTime()) out.push(new Date(t).toISOString());
    }
  }
  return out;
}
