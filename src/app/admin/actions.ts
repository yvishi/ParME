"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { currentAdmin, endSession, isAdminEmail, LOGIN_LINK_MINUTES, loginToken } from "@/lib/admin-auth";
import { addOpenTime, addTimeOff, DAYS, removeOpenTime, removeTimeOff, saveWeeklyHours, todayIST, type Weekly } from "@/lib/availability";
import { adminLoginEmail, adminLoginUrl, trySend } from "@/lib/email";

export type ActionState = { ok?: string; error?: string } | null;

// Server Actions can be called directly, not only from these forms, so each one checks the sign-in itself.
async function requireAdmin() {
  if (!(await currentAdmin())) redirect("/admin/login");
}

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date");
const range = z
  .object({ start: time, end: time })
  .refine((r) => r.start < r.end, "Each 'to' time must be after its 'from' time");

const fail = (e: unknown): ActionState => {
  if (e instanceof z.ZodError) return { error: e.issues[0]?.message ?? "Please check the times" };
  console.error("[admin]", e);
  return { error: "Couldn't save to your calendar. Please try again in a minute." };
};

export async function requestLoginLink(_: ActionState, form: FormData): Promise<ActionState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) return { error: "Please enter a valid email" };
  // Same reply either way, so the page doesn't reveal which addresses are allowed.
  if (isAdminEmail(email)) {
    await trySend(adminLoginEmail(email, adminLoginUrl(loginToken(email)), LOGIN_LINK_MINUTES));
  }
  return { ok: `If that address is allowed, a sign-in link is on its way. Check your inbox (and spam).` };
}

export async function signOut() {
  await endSession();
  redirect("/admin/login");
}

export async function saveWeekly(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const raw = JSON.parse(String(form.get("weekly") ?? "{}")) as Record<string, unknown>;
    const weekly = Object.fromEntries(
      DAYS.map((d) => {
        const ranges = z.array(range).max(6).parse(raw[d.code] ?? []).sort((a, b) => a.start.localeCompare(b.start));
        if (ranges.some((r, i) => i > 0 && r.start < ranges[i - 1].end)) {
          throw new z.ZodError([{ code: "custom", path: [d.code], message: `${d.label}: the times overlap`, input: ranges }]);
        }
        return [d.code, ranges];
      }),
    ) as Weekly;
    await saveWeeklyHours(weekly);
  } catch (e) {
    return fail(e);
  }
  refresh();
  return { ok: "Weekly hours saved. The booking page uses them straight away." };
}

export async function addExtra(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const d = date.parse(form.get("date"));
    if (d < todayIST()) return { error: "Pick today or a later date" };
    await addOpenTime(d, range.parse({ start: form.get("start"), end: form.get("end") }));
  } catch (e) {
    return fail(e);
  }
  refresh();
  return { ok: "Added." };
}

export async function removeExtra(form: FormData) {
  await requireAdmin();
  await removeOpenTime(z.string().min(1).parse(form.get("id")));
  refresh();
}

export async function addOff(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const from = date.parse(form.get("from"));
    const to = date.parse(form.get("to") || from);
    if (to < from) return { error: "The end date must be on or after the start date" };
    if (to < todayIST()) return { error: "Those dates are in the past" };
    await addTimeOff(from, to, z.string().trim().max(60).parse(form.get("note") ?? ""));
  } catch (e) {
    return fail(e);
  }
  refresh();
  return { ok: "Time off added. Parents can't book on those days." };
}

export async function removeOff(form: FormData) {
  await requireAdmin();
  await removeTimeOff(z.string().min(1).parse(form.get("id")));
  refresh();
}
