import { handleSchedule } from "@vercel/schedules";
import { sendDueReminders } from "@/lib/reminders";

// Private schedule target (see "schedules" in vercel.json). Every 15 minutes, sends due session reminders.
export const POST = handleSchedule(async (metadata) => {
  const sent = await sendDueReminders();
  console.log(`[reminders] ${metadata.executionId} sent ${sent.length}`, sent);
});
