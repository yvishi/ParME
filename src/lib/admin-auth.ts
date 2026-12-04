import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Sign-in for the counsellor's admin page: she enters her email and gets a one-tap link.
 * No passwords and no user table: a signed, short-lived token in the link, then a signed session cookie.
 *
 * ADMIN_SECRET   signs both (required; without it the admin page stays switched off)
 * ADMIN_EMAILS   comma-separated addresses allowed in (defaults to GOOGLE_ACCOUNT_EMAIL)
 */

const SESSION_COOKIE = "parme_admin";
const LINK_MINUTES = 15;
const SESSION_DAYS = 30;

type Purpose = "login" | "session";
type Payload = { e: string; p: Purpose; x: number };

export const adminEnabled = () => Boolean(process.env.ADMIN_SECRET && adminEmails().length);

export function adminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS || process.env.GOOGLE_ACCOUNT_EMAIL || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export const isAdminEmail = (email: string) => adminEmails().includes(email.trim().toLowerCase());

const sign = (data: string) => createHmac("sha256", process.env.ADMIN_SECRET!).update(data).digest("base64url");

function issue(email: string, p: Purpose, ttlMs: number): string {
  const body = Buffer.from(JSON.stringify({ e: email.toLowerCase(), p, x: Date.now() + ttlMs } satisfies Payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function read(token: string | undefined, p: Purpose): string | null {
  if (!token || !adminEnabled()) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString()) as Payload;
    // Re-check the allow-list so removing an address from ADMIN_EMAILS signs that person out.
    return data.p === p && data.x > Date.now() && isAdminEmail(data.e) ? data.e : null;
  } catch {
    return null;
  }
}

export const loginToken = (email: string) => issue(email, "login", LINK_MINUTES * 60_000);
export const LOGIN_LINK_MINUTES = LINK_MINUTES;
export const emailFromLoginToken = (token: string | undefined) => read(token, "login");

export async function startSession(email: string) {
  (await cookies()).set(SESSION_COOKIE, issue(email, "session", SESSION_DAYS * 86_400_000), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in admin's email, or null. */
export async function currentAdmin(): Promise<string | null> {
  return read((await cookies()).get(SESSION_COOKIE)?.value, "session");
}
