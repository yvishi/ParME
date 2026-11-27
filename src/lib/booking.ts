import "server-only";
import { randomUUID } from "node:crypto";
import { availableTimes, bookInvitee, calendlyEnabled } from "./calendly";
import { createOrder, razorpayEnabled } from "./razorpay";
import { contact, getService, type Service } from "./site";
import { getStore, usingDatabase, type Booking } from "./store";

export const HOLD_MINUTES = 10;
export const BOOKING_WINDOW_DAYS = 21; // Calendly allows up to 31
const MIN_NOTICE_MINUTES = 120;

/** Demo mode fills in missing Calendly / Razorpay / DB config locally. Never allowed in production. */
export function integrationStatus() {
  const demo = { calendly: !calendlyEnabled(), razorpay: !razorpayEnabled(), database: !usingDatabase() };
  const anyDemo = demo.calendly || demo.razorpay || demo.database;
  const isProd = process.env.VERCEL_ENV === "production";
  return { demo, anyDemo, blocked: anyDemo && isProd };
}

export class BookingError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function requireBookable(serviceId: string): Service {
  const s = getService(serviceId);
  if (!s || !s.bookable) throw new BookingError("Unknown service", 404);
  if (integrationStatus().blocked) throw new BookingError(`Online booking is being set up. Please message us on ${contact.channel}.`, 503);
  return s;
}

const addMin = (iso: string, m: number) => new Date(Date.parse(iso) + m * 60_000).toISOString();

export async function getSlots(serviceId: string) {
  const service = requireBookable(serviceId);
  const from = new Date(Date.now() + MIN_NOTICE_MINUTES * 60_000);
  const to = new Date(from.getTime() + BOOKING_WINDOW_DAYS * 86400_000);
  const [times, taken] = await Promise.all([
    availableTimes(service, from, to),
    getStore().activeRanges(from.toISOString(), to.toISOString()),
  ]);
  // Hide slots that overlap a hold or booking made through this site but not yet visible in Calendly.
  return times.filter((t) => {
    const end = addMin(t, service.durationMin);
    return !taken.some((r) => Date.parse(t) < Date.parse(r.end) && Date.parse(r.start) < Date.parse(end));
  });
}

export type HoldInput = {
  serviceId: string;
  startTime: string;
  name: string;
  email: string;
  phone: string;
  childAge: string;
  concern: string;
  timezone: string;
};

export async function createHold(input: HoldInput) {
  const service = requireBookable(input.serviceId);
  const startTime = new Date(input.startTime).toISOString();

  // Re-check against live availability so stale pages can't hold an unavailable time.
  const open = await getSlots(service.id);
  if (!open.includes(startTime)) throw new BookingError("That time is no longer available. Please pick another slot.", 409);

  const store = getStore();
  const booking = await store.createHold({
    id: randomUUID(),
    serviceId: service.id,
    startTime,
    endTime: addMin(startTime, service.durationMin),
    name: input.name,
    email: input.email,
    phone: input.phone,
    childAge: input.childAge,
    concern: input.concern,
    timezone: input.timezone,
    amountInr: service.priceInr,
    holdExpiresAt: addMin(new Date().toISOString(), HOLD_MINUTES),
  });

  if (service.priceInr === 0) {
    // Free sessions skip payment and are booked straight away.
    const done = await finalizeBooking(booking.id, null);
    return { booking: done, order: null };
  }

  const order = await createOrder(service.priceInr, booking.id, { bookingId: booking.id, service: service.id });
  await store.update(booking.id, { razorpayOrderId: order.id });
  return { booking: { ...booking, razorpayOrderId: order.id }, order };
}

/**
 * Called after payment is verified (browser callback or Razorpay webhook, whichever is first).
 * Idempotent: only one caller wins the transition to "processing".
 */
export async function finalizeBooking(bookingId: string, paymentId: string | null): Promise<Booking> {
  const store = getStore();
  const service = (b: Booking) => getService(b.serviceId)!;

  let won = false;
  try {
    // "expired" is allowed: if the parent paid just after the hold lapsed we still try to book the slot.
    won = await store.transition(bookingId, ["held", "expired"], "processing", paymentId ? { razorpayPaymentId: paymentId } : {});
  } catch {
    // Slot was re-taken after the hold expired (exclusion constraint). Record payment for manual follow-up.
    await store.update(bookingId, {
      status: "needs_attention",
      razorpayPaymentId: paymentId,
      note: "Paid after hold expired and slot was taken. Offer a new time or refund.",
    });
  }

  const current = await store.get(bookingId);
  if (!current) throw new BookingError("Booking not found", 404);
  if (!won) return current;

  try {
    const inv = await bookInvitee(service(current), current);
    await store.update(bookingId, {
      status: "confirmed",
      calendlyInviteeUri: inv.uri,
      cancelUrl: inv.cancel_url || null,
      rescheduleUrl: inv.reschedule_url || null,
    });
  } catch (e) {
    console.error("[booking] Calendly booking failed", bookingId, e);
    await store.update(bookingId, {
      status: "needs_attention",
      note: `Payment received but calendar booking failed: ${(e as Error).message.slice(0, 300)}`,
    });
  }
  return (await store.get(bookingId))!;
}
