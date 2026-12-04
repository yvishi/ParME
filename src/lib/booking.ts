import "server-only";
import { randomUUID } from "node:crypto";
import { availableTimes, bookEvent, calendarEnabled, cancelCalendarEvent } from "./calendar";
import { confirmationEmail, ownerAlertEmail, ownerNewBookingEmail, releasedEmail, trySend } from "./email";
import { capturePayment, createOrder, razorpayEnabled } from "./razorpay";
import { contact, getService, type Service } from "./site";
import { getStore, usingDatabase, type Booking } from "./store";

export const HOLD_MINUTES = 10;
export const BOOKING_WINDOW_DAYS = 21;
const MIN_NOTICE_MINUTES = 120;

/** Demo mode fills in missing Google / Razorpay / DB config locally. Never allowed in production. */
export function integrationStatus() {
  const demo = { calendar: !calendarEnabled(), razorpay: !razorpayEnabled(), database: !usingDatabase() };
  const anyDemo = demo.calendar || demo.razorpay || demo.database;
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
  // Hide slots held on this site (holds aren't on the calendar until paid).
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
 *   1. put the session on the calendar → fails: don't capture; Razorpay refunds the authorization automatically
 *   2. capture the payment             → fails: delete the calendar event
 *   3. confirmed, then emails go out (an email failure never undoes a booking)
 */
export async function finalizeBooking(bookingId: string, paymentId: string | null): Promise<Booking> {
  const store = getStore();
  const release = (note: string) => store.update(bookingId, { status: "released", note: note.slice(0, 500) });
  const finish = async () => {
    const b = (await store.get(bookingId))!;
    if (b.status === "confirmed") await Promise.all([trySend(confirmationEmail(b)), trySend(ownerNewBookingEmail(b))]);
    if (b.status === "released") await Promise.all([trySend(releasedEmail(b)), trySend(ownerAlertEmail(b))]);
    if (b.status === "needs_attention") await trySend(ownerAlertEmail(b));
    return b;
  };

  // Look the session up before claiming the booking. A server running other code (an older deploy, or local dev
  // sharing this database) may not know it. Leave the booking untouched so a server that does know it can finish;
  // if none does, the hold lapses and Razorpay refunds the uncaptured payment on its own.
  const before = await store.get(bookingId);
  if (!before) throw new BookingError("Booking not found", 404);
  const service = getService(before.serviceId);
  if (!service) {
    console.error("[booking] Session type not known on this server; leaving booking untouched", bookingId, before.serviceId);
    throw new BookingError("We couldn't confirm this session right now. Your payment has not been taken.", 503);
  }

  let won = false;
  try {
    // "expired" is allowed: if the parent paid just after the hold lapsed we still try to book the slot.
    won = await store.transition(bookingId, ["held", "expired"], "processing", paymentId ? { razorpayPaymentId: paymentId } : {});
  } catch {
    // Slot was re-taken after the hold expired (exclusion constraint). Nothing captured, so nothing to refund by hand.
    // Also a transition, so only one caller (browser or webhook) sends the emails.
    const released = await store.transition(bookingId, ["held", "expired"], "released", {
      razorpayPaymentId: paymentId,
      note: "Paid after the hold expired and the slot was taken. Payment not captured; Razorpay refunds it.",
    });
    if (released) return finish();
  }

  const current = await store.get(bookingId);
  if (!current) throw new BookingError("Booking not found", 404);
  if (!won) return current;

  // 1. Put it on the calendar (also emails the Google invite with the Meet link).
  let ev;
  try {
    ev = await bookEvent(service, current);
  } catch (e) {
    console.error("[booking] Calendar booking failed; payment left uncaptured", bookingId, e);
    await release(`Calendar booking failed, payment not captured: ${(e as Error).message}`);
    return finish();
  }
  await store.update(bookingId, { calendarEventId: ev.eventId, meetLink: ev.meetLink });

  // 2. Take the money.
  if (paymentId && current.amountInr > 0) {
    try {
      await capturePayment(paymentId, current.amountInr);
    } catch (e) {
      console.error("[booking] Capture failed; deleting calendar event", bookingId, e);
      try {
        await cancelCalendarEvent(ev.eventId);
        await release(`Capture failed, calendar event deleted: ${(e as Error).message}`);
      } catch (e2) {
        await store.update(bookingId, {
          status: "needs_attention",
          note: `Capture failed AND calendar delete failed. Booked but unpaid: ${(e as Error).message} / ${(e2 as Error).message}`.slice(0, 500),
        });
      }
      return finish();
    }
  }

  // 3. Done.
  await store.update(bookingId, { status: "confirmed" });
  return finish();
}
