# Parenting Made Easy: Priti Bansal

Website and booking system for a parent & child counsellor. Next.js 16 (App Router, Cache Components), Tailwind v4, hosted on Vercel.

## Booking flow

1. Parent picks a service → `GET /api/slots` returns open times from **Calendly** (`event_type_available_times`), minus anything held or booked on this site.
2. Parent picks a time and enters details → `POST /api/bookings` places a **10-minute hold** in **Neon Postgres** (an exclusion constraint makes overlapping holds impossible) and creates a **Razorpay** order.
3. Razorpay Checkout (UPI / cards / netbanking) → `POST /api/bookings/verify` checks the signature of the **authorized** (not yet captured) payment, books the slot in Calendly (`POST /invitees`), and only then **captures** the payment. If Calendly fails the payment is never captured and Razorpay refunds it automatically; if capture fails the Calendly event is cancelled. Calendly sends the invite, meeting link and reminders.
4. `POST /api/webhooks/razorpay` is a backup (`payment.authorized` event) that books and captures if the parent closes the tab after paying.

If the payment succeeds but Calendly rejects the booking, the row is marked `needs_attention` and the parent is told Priti will follow up.
Free services (price 0) skip payment.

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
- [ ] Calendly plan with Scheduling API, personal access token, one event type per service
- [ ] Razorpay account (KYC), API keys, webhook secret
- [ ] Review of the policy pages (`src/app/policies/[slug]/page.tsx`)
- [ ] Higher-resolution portrait (current one is cropped from the business card)
- [ ] Email, Facebook, LinkedIn, city; whether in-person sessions are offered
- [ ] Domain name
