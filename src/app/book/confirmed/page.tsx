import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarCheck, CircleAlert, Clock, Video } from "lucide-react";
import { ContactIcon } from "@/components/Icon";
import { contact, formatInr, getService } from "@/lib/site";
import { getStore } from "@/lib/store";

export const metadata: Metadata = { title: "Booking confirmed", robots: { index: false } };

export default function ConfirmedPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <Suspense fallback={<div className="card p-12 text-center text-muted">Loading your booking…</div>}>
        <BookingDetails searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function BookingDetails({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const { id } = await searchParams;
  const booking = id ? await getStore().get(id) : null;
  if (!booking) notFound();
  const service = getService(booking.serviceId);
  const when = new Intl.DateTimeFormat("en-IN", {
    timeZone: booking.timezone,
    dateStyle: "full",
    timeStyle: "short",
  }).format(new Date(booking.startTime));

  const ok = booking.status === "confirmed";
  const processing = booking.status === "processing";
  const released = booking.status === "released";

  return (
      <div className="card p-8 text-center sm:p-12">
        <span className={`mx-auto grid size-16 place-items-center rounded-full ${ok ? "bg-blush text-brand" : "bg-amber-50 text-amber-600"}`}>
          {ok ? <CalendarCheck className="size-8" aria-hidden /> : processing ? <Clock className="size-8" aria-hidden /> : <CircleAlert className="size-8" aria-hidden />}
        </span>
        <h1 className="mt-6 font-serif text-3xl font-bold text-plum">
          {ok ? "You're booked!" : processing ? "Confirming your booking…" : released ? "We couldn't book that time" : "Payment received"}
        </h1>
        <p className="mt-3 text-muted">
          {ok
            ? `Thank you, ${booking.name.split(" ")[0]}. A confirmation email and a Google Calendar invite with the Meet link are on their way to ${booking.email}.`
            : processing
              ? "This usually takes a few seconds. Refresh the page in a moment."
              : released
                ? "That slot couldn't be added to the calendar, so you haven't been charged. If money left your account, Razorpay returns it automatically within 5–7 working days. Please pick another time or message Priti."
                : "Your payment is safe. We couldn't add the session to the calendar automatically, so Priti will contact you within one working day to confirm a time."}
        </p>

        <dl className="mx-auto mt-8 max-w-sm space-y-3 rounded-2xl bg-blush-soft p-5 text-left text-sm">
          <div className="flex justify-between gap-4"><dt className="text-muted">Session</dt><dd className="text-right font-semibold text-ink">{service?.title}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">When</dt><dd className="text-right font-semibold text-ink">{when}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Amount</dt><dd className="font-semibold text-ink">{formatInr(booking.amountInr)}</dd></div>
          <div className="flex justify-between gap-4"><dt className="text-muted">Reference</dt><dd className="font-mono text-xs text-ink">{booking.id.slice(0, 8).toUpperCase()}</dd></div>
        </dl>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          {ok && booking.meetLink && <a href={booking.meetLink} target="_blank" rel="noopener" className="btn-secondary"><Video className="size-4" aria-hidden /> Google Meet link</a>}
          <a href={contact.href} target="_blank" rel="noopener" className="btn-secondary">
            <ContactIcon className="size-4" /> Message Priti
          </a>
          {released ? (
            <Link href="/book" className="btn-primary">Pick another time</Link>
          ) : (
            <Link href="/" className="btn-primary">Back to home</Link>
          )}
        </div>
      </div>
  );
}
