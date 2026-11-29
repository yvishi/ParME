import "server-only";

/**
 * One Gmail account (the counsellor's) authorised once with `npm run google:auth`.
 * The refresh token lets the server act as that account for Calendar and Gmail.
 */
export const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events", // read availability, create/delete bookings
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly", // find the availability calendar by name (setup only)
  "https://www.googleapis.com/auth/calendar.app.created", // create the "Booking availability" calendar if missing (setup only)
  "https://www.googleapis.com/auth/gmail.send", // confirmation, reminder and alert emails
];

export const googleEnabled = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REFRESH_TOKEN);

const g = globalThis as unknown as { __parmeGoogleToken?: { token: string; expiresAt: number } };

async function accessToken(): Promise<string> {
  const cached = g.__parmeGoogleToken;
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN!,
    }),
    cache: "no-store",
  });
  if (!res.ok) {
    // invalid_grant = the counsellor revoked access or the token expired: run `npm run google:auth` again.
    throw new Error(`Google token refresh failed ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  g.__parmeGoogleToken = { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return data.access_token;
}

export async function google<T>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? (init.body === undefined ? "GET" : "POST"),
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google ${res.status} on ${new URL(url).pathname}: ${(await res.text()).slice(0, 400)}`);
  return (res.status === 204 ? undefined : await res.json()) as T;
}
