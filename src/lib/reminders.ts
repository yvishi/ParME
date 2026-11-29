import "server-only";
import { reminderEmail, trySend } from "./email";
import { getStore, type ReminderKind } from "./store";

/**
 * Sends reminder emails to parents. Runs every 15 minutes (Vercel Hobby adds up to 15 minutes of jitter).
 * Safe to run at any time and any number of times: it only sends what is due, and each reminder is claimed
 * in the database before sending so overlapping runs can't send it twice.
 *
 * - 24h: sessions starting within the next 24 hours (but not in the next 2), if booked at least a day ahead.
 * - 1h:  sessions starting within the next 70 minutes.
 */
export async function sendDueReminders(now = new Date()) {
  const store = getStore();
  const iso = (ms: number) => new Date(now.getTime() + ms).toISOString();
  const H = 3600_000;

  const plan: { kind: ReminderKind; from: string; to: string; keep?: (b: { startTime: string; createdAt: string }) => boolean }[] = [
    { kind: "24h", from: iso(2 * H), to: iso(24 * H), keep: (b) => Date.parse(b.startTime) - Date.parse(b.createdAt) >= 24 * H },
    { kind: "1h", from: iso(0), to: iso(70 * 60_000) },
  ];

  const sent: string[] = [];
  for (const { kind, from, to, keep } of plan) {
    for (const b of await store.dueReminders(kind, from, to)) {
      if (keep && !keep(b)) continue;
      if (!(await store.claimReminder(b.id, kind))) continue; // another run got it
      if (await trySend(reminderEmail(b, kind))) sent.push(`${kind}:${b.id.slice(0, 8)}`);
    }
  }
  return sent;
}
