// One-time setup: connect the counsellor's Gmail account to the site.
//
//   1. Put GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (a "Desktop app" OAuth client) in .env.local
//   2. npm run google:auth
//   3. Sign in as the counsellor's Gmail account in the browser window and allow access
//
// Writes GOOGLE_REFRESH_TOKEN, GOOGLE_ACCOUNT_EMAIL and GOOGLE_AVAILABILITY_CALENDAR_ID into .env.local.
// The token is never printed.

import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { execFile } from "node:child_process";

const ENV_FILE = ".env.local";
const AVAILABILITY_NAME = process.env.GOOGLE_AVAILABILITY_CALENDAR_NAME || "Booking availability";
const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.calendarlist.readonly",
  "https://www.googleapis.com/auth/calendar.app.created",
  "https://www.googleapis.com/auth/gmail.send",
];

if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error(`Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to ${ENV_FILE} first.`);
  process.exit(1);
}

const verifier = randomBytes(32).toString("base64url");
const challenge = createHash("sha256").update(verifier).digest("base64url");
const state = randomBytes(16).toString("hex");

const server = createServer();
server.listen(0, "127.0.0.1", () => {
  const redirectUri = `http://127.0.0.1:${server.address().port}/callback`;
  const url =
    "https://accounts.google.com/o/oauth2/v2/auth?" +
    new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: SCOPES.join(" "),
      access_type: "offline", // ask for a refresh token
      prompt: "consent", // always return one, even if access was granted before
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    });
  console.log("\nOpen this link, sign in as the counsellor's Gmail account and allow access:\n\n" + url + "\n");
  if (process.platform === "darwin") execFile("open", [url]);

  server.on("request", async (req, res) => {
    const q = new URL(req.url, redirectUri).searchParams;
    if (!req.url.startsWith("/callback")) return res.writeHead(404).end();
    try {
      if (q.get("state") !== state) throw new Error("State mismatch, please run the script again.");
      if (q.get("error")) throw new Error(`Google returned: ${q.get("error")}`);

      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code: q.get("code"),
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          code_verifier: verifier,
        }),
      });
      const tokens = await tokenRes.json();
      if (!tokenRes.ok || !tokens.refresh_token) throw new Error(`Token exchange failed: ${JSON.stringify(tokens).slice(0, 300)}`);
      const granted = new Set(String(tokens.scope).split(" "));
      const missing = SCOPES.filter((s) => !granted.has(s));
      if (missing.length) throw new Error(`These permissions weren't ticked on the consent screen: ${missing.join(", ")}. Run again and allow all.`);

      const list = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=250", {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      }).then((r) => r.json());
      const primary = list.items?.find((c) => c.primary);
      let availability = list.items?.find((c) => c.summary?.trim().toLowerCase() === AVAILABILITY_NAME.toLowerCase());
      if (!availability) {
        const created = await fetch("https://www.googleapis.com/calendar/v3/calendars", {
          method: "POST",
          headers: { Authorization: `Bearer ${tokens.access_token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            summary: AVAILABILITY_NAME,
            description: "Each event on this calendar is a window parents can book sessions in. Titles don't matter.",
            timeZone: "Asia/Kolkata",
          }),
        });
        if (created.ok) {
          availability = await created.json();
          console.log(`Created the "${AVAILABILITY_NAME}" calendar. Add events to it for the hours you want to offer.`);
        } else console.log(`Couldn't create the "${AVAILABILITY_NAME}" calendar (${created.status}). Create it in Google Calendar and run this again.`);
      }

      const updates = { GOOGLE_REFRESH_TOKEN: tokens.refresh_token, GOOGLE_ACCOUNT_EMAIL: primary?.id ?? "" };
      if (availability) updates.GOOGLE_AVAILABILITY_CALENDAR_ID = availability.id;
      writeEnv(updates);

      console.log(`Connected ${primary?.id ?? "(unknown account)"}. Saved to ${ENV_FILE}: ${Object.keys(updates).join(", ")}`);
      if (primary?.timeZone && primary.timeZone !== "Asia/Kolkata") {
        console.log(`\nNote: the main calendar's time zone is ${primary.timeZone}. Set it to India Standard Time in Google Calendar → Settings → General.`);
      }
      res.writeHead(200, { "Content-Type": "text/html" }).end("<h2>Connected. You can close this tab.</h2>");
    } catch (e) {
      console.error(String(e.message ?? e));
      res.writeHead(400, { "Content-Type": "text/html" }).end("<h2>Something went wrong. Check the terminal.</h2>");
    } finally {
      server.close();
    }
  });
});

function writeEnv(updates) {
  let text = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, "utf8") : "";
  for (const [k, v] of Object.entries(updates)) {
    const line = `${k}=${v}`;
    const re = new RegExp(`^${k}=.*$`, "m");
    text = re.test(text) ? text.replace(re, () => line) : `${text.replace(/\n?$/, "\n")}${line}\n`;
  }
  writeFileSync(ENV_FILE, text);
}
