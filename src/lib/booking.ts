import "server-only";
import { randomUUID } from "node:crypto";
import { availableTimes, bookInvitee, calendlyEnabled, cancelEvent } from "./calendly";
import { capturePayment, createOrder, razorpayEnabled } from "./razorpay";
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
 * Called once the payment is authorized (browser callback or Razorpay `payment.authorized` webhook, whichever is first).
 * Idempotent: only one caller wins the transition to "processing".
 *
 * Order of operations keeps payment and booking all-or-nothing:
 *   1. book the slot in Calendly   → fails: don't capture; Razorpay refunds the authorization automatically
 *   2. capture the payment         → fails: cancel the Calendly event
 *   3. confirmed
 */
export async function finalizeBooking(bookingId: string, paymentId: string | null): Promise<Booking> {
  const store = getStore();
  const release = (note: string) => store.update(bookingId, { status: "released", note: note.slice(0, 500) });

  let won = false;
  try {
    // "expired" is allowed: if the parent paid just after the hold lapsed we still try to book the slot.
    won = await store.transition(bookingId, ["held", "expired"], "processing", paymentId ? { razorpayPaymentId: paymentId } : {});
  } catch {
    // Slot was re-taken after the hold expired (exclusion constraint). Nothing captured, so nothing to refund by hand.
    await store.update(bookingId, {
      status: "released",
      razorpayPaymentId: paymentId,
      note: "Paid after the hold expired and the slot was taken. Payment not captured; Razorpay refunds it.",
    });
  }

  const current = await store.get(bookingId);
  if (!current) throw new BookingError("Booking not found", 404);
  if (!won) return current;
  const service = getService(current.serviceId)!;

  // 1. Book in Calendly.
  let inv;
  try {
    inv = await bookInvitee(service, current);
  } catch (e) {
    console.error("[booking] Calendly booking failed; payment left uncaptured", bookingId, e);
    await release(`Calendly booking failed, payment not captured: ${(e as Error).message}`);
    return (await store.get(bookingId))!;
  }
  await store.update(bookingId, {
    calendlyInviteeUri: inv.uri,
    cancelUrl: inv.cancel_url || null,
    rescheduleUrl: inv.reschedule_url || null,
  });

  // 2. Take the money.
  if (paymentId && current.amountInr > 0) {
    try {
      await capturePayment(paymentId, current.amountInr);
    } catch (e) {
      console.error("[booking] Capture failed; cancelling Calendly event", bookingId, e);
      try {
        await cancelEvent(inv.event, "Payment could not be completed");
        await release(`Capture failed, Calendly event cancelled: ${(e as Error).message}`);
      } catch (e2) {
        await store.update(bookingId, {
          status: "needs_attention",
          note: `Capture failed AND Calendly cancel failed. Booked but unpaid: ${(e as Error).message} / ${(e2 as Error).message}`.slice(0, 500),
        });
      }
      return (await store.get(bookingId))!;
    }
  }

  // 3. Done.
  await store.update(bookingId, { status: "confirmed" });
  return (await store.get(bookingId))!;
}
