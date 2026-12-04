import "server-only";
import { google, googleEnabled } from "./google";
import { formatInr, getService, site } from "./site";
import type { Booking } from "./store";

/** Emails go out from the counsellor's Gmail, so replies land in her inbox. */

const siteUrl = () =>
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");

/** Where "new booking" and "needs attention" alerts go. Defaults to the connected Gmail address. */
const ownerEmail = () => process.env.BOOKING_NOTIFY_EMAIL || process.env.GOOGLE_ACCOUNT_EMAIL || "";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const b64url = (s: string | Buffer) => Buffer.from(s).toString("base64url");
const encodeHeader = (s: string) => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${Buffer.from(s).toString("base64")}?=`);

export async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  if (!googleEnabled()) {
    console.log(`[email:demo] to=${to} subject="${subject}"\n${text}`);
    return;
  }
  const boundary = `parme_${Math.random().toString(36).slice(2)}`;
  const mime = [
    `To: ${to}`,
    `Subject: ${encodeHeader(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(text).toString("base64"),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(html).toString("base64"),
    `--${boundary}--`,
  ].join("\r\n");
  await google("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { body: { raw: b64url(mime) } });
}

// ---------- Templates ----------

const when = (b: Booking, tz = b.timezone) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: tz, dateStyle: "full", timeStyle: "short" }).format(new Date(b.startTime)) +
  (tz === "Asia/Kolkata" ? " IST" : ` (${tz})`);
const ref = (b: Booking) => b.id.slice(0, 8).toUpperCase();
const first = (b: Booking) => b.name.split(" ")[0];

function layout(title: string, body: string) {
  return `<!doctype html><html><body style="margin:0;background:#fff6f9;font-family:Arial,Helvetica,sans-serif;color:#3a2430">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #f3d3df;border-radius:16px">
<tr><td style="padding:28px 28px 8px"><div style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#a3164f;font-weight:bold">${esc(site.brand)}</div>
<h1 style="margin:8px 0 0;font-size:22px;color:#5c0a2e">${esc(title)}</h1></td></tr>
<tr><td style="padding:8px 28px 28px;font-size:15px;line-height:1.6">${body}</td></tr></table>
<div style="padding:16px;font-size:12px;color:#7b5b69">${esc(site.name)} · ${esc(site.role)}</div>
</td></tr></table></body></html>`;
}

const button = (href: string, label: string) =>
  `<p style="margin:20px 0"><a href="${esc(href)}" style="display:inline-block;background:#a3164f;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-weight:bold">${esc(label)}</a></p>`;

function details(rows: [string, string][]) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;background:#fff6f9;border-radius:12px;margin:16px 0">${rows
    .map(([k, v]) => `<tr><td style="padding:8px 14px;color:#7b5b69;font-size:14px;white-space:nowrap">${esc(k)}</td><td style="padding:8px 14px;font-weight:bold;font-size:14px">${esc(v)}</td></tr>`)
    .join("")}</table>`;
}
const textRows = (rows: [string, string][]) => rows.map(([k, v]) => `${k}: ${v}`).join("\n");

function sessionRows(b: Booking, tz?: string): [string, string][] {
  const service = getService(b.serviceId);
  return [
    ["Session", service?.title ?? b.serviceId],
    ["When", when(b, tz)],
    ["Length", `${service?.durationMin ?? ""} minutes`],
    ["Amount", formatInr(b.amountInr)],
    ["Reference", ref(b)],
  ];
}

/** To the parent once the session is booked and paid. */
export function confirmationEmail(b: Booking) {
  const rows = sessionRows(b);
  const meet = b.meetLink;
  const subject = `Booked: ${getService(b.serviceId)?.title ?? "your session"} on ${when(b)}`;
  const html = layout(
    "Your session is booked",
    `<p>Hi ${esc(first(b))},</p><p>Thank you for booking with ${esc(site.name)}. Here are your details:</p>${details(rows)}
${meet ? `<p>Join on Google Meet at the time of your session:</p>${button(meet, "Join Google Meet")}<p style="font-size:13px;color:#7b5b69">${esc(meet)}</p>` : ""}
<p>You'll also get a Google Calendar invite with the same link, and a reminder before the session.</p>
<p style="font-size:13px;color:#7b5b69">Need to change or cancel? Just reply to this email. See our <a href="${siteUrl()}/policies/refunds" style="color:#a3164f">cancellation &amp; refund policy</a>.</p>`,
  );
  const text = `Hi ${first(b)},\n\nYour session with ${site.name} is booked.\n\n${textRows(rows)}\n${meet ? `\nGoogle Meet: ${meet}\n` : ""}\nNeed to change or cancel? Reply to this email.\nCancellation & refund policy: ${siteUrl()}/policies/refunds`;
  return { to: b.email, subject, html, text };
}

/** To the parent before the session. */
export function reminderEmail(b: Booking, kind: "24h" | "1h") {
  const rows = sessionRows(b).filter(([k]) => k !== "Amount");
  const meet = b.meetLink;
  const lead = kind === "24h" ? "is tomorrow" : "starts in about an hour";
  const subject = `Reminder: your session ${lead} (${when(b)})`;
  const html = layout(
    `Your session ${lead}`,
    `<p>Hi ${esc(first(b))},</p><p>A quick reminder of your session with ${esc(site.name)}.</p>${details(rows)}
${meet ? button(meet, "Join Google Meet") + `<p style="font-size:13px;color:#7b5b69">${esc(meet)}</p>` : ""}
<p style="font-size:13px;color:#7b5b69">Can't make it? Reply to this email as soon as you can.</p>`,
  );
  const text = `Hi ${first(b)},\n\nReminder: your session with ${site.name} ${lead}.\n\n${textRows(rows)}\n${meet ? `\nGoogle Meet: ${meet}\n` : ""}\nCan't make it? Reply to this email.`;
  return { to: b.email, subject, html, text };
}

/** To the parent when the slot couldn't be booked and the payment was never captured. */
export function releasedEmail(b: Booking) {
  const subject = "We couldn't book your session: you haven't been charged";
  const html = layout(
    "We couldn't book that time",
    `<p>Hi ${esc(first(b))},</p><p>Sorry, the time you picked (${esc(when(b))}) couldn't be added to the calendar, so <strong>we didn't take your payment</strong>.</p>
<p>If money left your account, Razorpay returns it automatically within 5–7 working days. You don't need to do anything.</p>
${button(`${siteUrl()}/book?service=${encodeURIComponent(b.serviceId)}`, "Pick another time")}
<p style="font-size:13px;color:#7b5b69">Reference ${esc(ref(b))}. Questions? Reply to this email.</p>`,
  );
  const text = `Hi ${first(b)},\n\nThe time you picked (${when(b)}) couldn't be booked, so we didn't take your payment. If money left your account, Razorpay returns it automatically within 5–7 working days.\n\nPick another time: ${siteUrl()}/book?service=${b.serviceId}\nReference ${ref(b)}`;
  return { to: b.email, subject, html, text };
}

/** To the counsellor for every confirmed booking, with the parent's private notes. */
export function ownerNewBookingEmail(b: Booking) {
  const rows: [string, string][] = [
    ...sessionRows(b, site.timezone),
    ["Parent", b.name],
    ["Email", b.email],
    ["Phone", b.phone],
    ["Child's age", b.childAge || "—"],
  ];
  const subject = `New booking: ${b.name}, ${when(b, site.timezone)}`;
  const html = layout(
    "New booking",
    `${details(rows)}${b.concern ? `<p><strong>What they'd like help with:</strong></p><p style="white-space:pre-wrap">${esc(b.concern)}</p>` : ""}
${b.meetLink ? button(b.meetLink, "Google Meet link") : ""}<p style="font-size:13px;color:#7b5b69">It's on your Google Calendar too.</p>`,
  );
  const text = `New booking\n\n${textRows(rows)}\n\n${b.concern ? `Concern:\n${b.concern}\n\n` : ""}${b.meetLink ? `Meet: ${b.meetLink}` : ""}`;
  return { to: ownerEmail(), subject, html, text };
}

/** To the counsellor when something needs a human: booking failed, or booked but unpaid. */
export function ownerAlertEmail(b: Booking) {
  const rows: [string, string][] = [
    ...sessionRows(b, site.timezone),
    ["Status", b.status],
    ["Parent", `${b.name} · ${b.email} · ${b.phone}`],
    ["Razorpay payment", b.razorpayPaymentId ?? "—"],
  ];
  const action =
    b.status === "needs_attention"
      ? "This needs you: check Razorpay and your calendar, then contact the parent."
      : "No action needed: the payment wasn't captured and Razorpay refunds it automatically. The parent has been told. You may want to reach out.";
  const subject = `${b.status === "needs_attention" ? "ACTION NEEDED" : "Booking failed"}: ${b.name}, ${when(b, site.timezone)}`;
  const html = layout(b.status === "needs_attention" ? "A booking needs your attention" : "A booking didn't go through", `<p>${esc(action)}</p>${details(rows)}${b.note ? `<p style="font-size:13px;color:#7b5b69">Details: ${esc(b.note)}</p>` : ""}`);
  const text = `${action}\n\n${textRows(rows)}\n\n${b.note ?? ""}`;
  return { to: ownerEmail(), subject, html, text };
}

/** One-tap sign-in link for the availability page. */
export function adminLoginEmail(to: string, link: string, minutes: number) {
  const subject = `Sign in to manage your availability`;
  const html = layout(
    "Manage your availability",
    `<p>Tap the button to open your availability page. The link works for ${minutes} minutes.</p>${button(link, "Open my availability")}
<p style="font-size:13px;color:#7b5b69">If you didn't ask for this, you can ignore this email. Nobody can sign in without it.</p>`,
  );
  const text = `Open your availability page (the link works for ${minutes} minutes):\n${link}\n\nIf you didn't ask for this, you can ignore this email.`;
  return { to, subject, html, text };
}

export const adminLoginUrl = (token: string) => `${siteUrl()}/admin/auth?t=${encodeURIComponent(token)}`;

/** Sends without ever throwing: an email problem must not undo a booking. */
export async function trySend(mail: { to: string; subject: string; html: string; text: string }): Promise<boolean> {
  if (!mail.to) {
    console.warn("[email] no recipient for", mail.subject);
    return false;
  }
  try {
    await sendEmail(mail.to, mail.subject, mail.html, mail.text);
    return true;
  } catch (e) {
    console.error("[email] send failed", mail.subject, e);
    return false;
  }
}
