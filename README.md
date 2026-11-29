# Parenting Made Easy: Priti Bansal

Website and booking system for a parent & child counsellor. Next.js 16 (App Router, Cache Components), Tailwind v4, hosted on Vercel.

## Booking flow

Scheduling runs on the counsellor's own **Google Calendar** (a plain Gmail account), and emails go out from her **Gmail**.

1. Parent picks a service → `GET /api/slots` returns open times: windows from her **"Booking availability"** calendar, cut into slots of the service's length, minus anything marked Busy on her main calendar (with a 10-minute buffer) and anything held on this site.
2. Parent picks a time and enters details → `POST /api/bookings` places a **10-minute hold** in **Neon Postgres** (an exclusion constraint makes overlapping holds impossible) and creates a **Razorpay** order with **manual capture**.
3. Razorpay Checkout (UPI / cards / netbanking) → `POST /api/bookings/verify` checks the signature of the **authorized** payment, creates the event on her main calendar (parent as guest, auto-generated **Google Meet** link, Google emails the invite), and only then **captures** the payment.
   - Calendar fails → payment never captured, Razorpay refunds it automatically, booking `released`.
   - Capture fails → calendar event deleted, booking `released`.
   - Both fail → `needs_attention`.
4. `POST /api/webhooks/razorpay` is a backup (`payment.authorized` event) that books and captures if the parent closes the tab after paying.
5. Emails (`src/lib/email.ts`): confirmation with the Meet link to the parent, new-booking notice with the parent's notes to the counsellor, "you weren't charged" + an alert when a booking fails.
6. Reminders: a private Vercel Schedule (`session-reminders`, every 15 min) emails parents ~24 h and ~1 h before the session.

Free services (price 0) skip payment.

### Managing availability (for the counsellor)

In Google Calendar, add events to the **Booking availability** calendar for the hours you want to offer (repeating events work: e.g. Mon–Fri 10:00–13:00). Anything on your main calendar marked **Busy** blocks those times automatically. Mark personal events **Free** if they shouldn't block bookings.

### Connecting the Gmail account (once)

1. Google Cloud Console: create a project, enable **Google Calendar API** and **Gmail API**.
2. OAuth consent screen: External, add the Gmail address as a test user, then **Publish app** (In production). Testing mode expires the token after 7 days.
3. Credentials → Create OAuth client ID → **Desktop app**. Put the ID and secret in `.env.local`.
4. Create a calendar named **Booking availability** in that Google account.
5. `npm run google:auth`, sign in as the counsellor's account, allow access (you'll see an "unverified app" warning: Advanced → continue). It saves the token and calendar ID to `.env.local`.
6. Copy the `GOOGLE_*` values to Vercel (Production and Preview).

## Local development

```bash
cp .env.example .env.local   # leave values empty for demo mode
npm install
npm run dev
```

Demo mode (missing keys) uses sample availability, a simulated payment and in-memory storage. It is refused in production.

## Branches (git flow)

- `main`: production
- `dev`: integration / development
- `feature/*`: branched from `dev`, merged back into `dev`

## Before launch: needed from the client

- [ ] Service prices and durations (`src/lib/site.ts`; current prices are placeholders)
- [ ] Google account connected (see above) and Booking availability calendar filled in
- [ ] Razorpay account (KYC), API keys, webhook secret
- [ ] Review of the policy pages (`src/app/policies/[slug]/page.tsx`)
- [ ] Higher-resolution portrait (current one is cropped from the business card)
- [ ] Email, Facebook, LinkedIn, city; whether in-person sessions are offered
- [ ] Domain name
