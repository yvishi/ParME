import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { integrationStatus } from "@/lib/booking";
import { bookableServices, contact, getService } from "@/lib/site";

export const metadata: Metadata = { title: "Book a session" };

export default function BookPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const status = integrationStatus();

  return (
    <div className="bg-gradient-to-b from-blush-soft to-transparent">
      <div className="mx-auto max-w-4xl px-4 pt-12 pb-8 sm:px-6">
        <span className="eyebrow">Book a session</span>
        <h1 className="mt-4 font-serif text-3xl font-bold text-plum sm:text-4xl">Book your session with Priti</h1>
        <p className="mt-3 text-muted">
          Choose a session and a time that suits you. Times are shown in your local time zone.
        </p>

        {status.anyDemo && !status.blocked && (
          <p className="mt-6 rounded-2xl border border-dashed border-rose-light bg-white px-4 py-3 text-sm text-brand">
            <strong>Demo mode:</strong> using sample{" "}
            {[status.demo.calendar && "availability", status.demo.razorpay && "payments", status.demo.database && "storage"]
              .filter(Boolean)
              .join(", ")}
            . No real bookings or charges are made. Add the missing keys in <code>.env.local</code> to go live.
          </p>
        )}
      </div>

      <div className="mx-auto max-w-4xl px-4 pb-8 sm:px-6">
        {status.blocked ? (
          <div className="card p-8 text-center">
            <p className="text-lg text-ink">Online booking is being set up.</p>
            <a href={contact.href} target="_blank" rel="noopener" className="btn-primary mt-6">
              Book on {contact.channel}
            </a>
          </div>
        ) : (
          <Suspense
            fallback={
              <div className="card flex items-center gap-2 p-8 text-muted">
                <Loader2 className="size-5 animate-spin" aria-hidden /> Loading…
              </div>
            }
          >
            <Wizard searchParams={searchParams} />
          </Suspense>
        )}
      </div>
    </div>
  );
}

async function Wizard({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  // A hidden service (e.g. the internal payment test) is offered only when its direct link is opened.
  const hidden = service ? getService(service) : undefined;
  const offered = hidden?.hidden && hidden.bookable ? [hidden, ...bookableServices] : bookableServices;
  const initial = offered.some((s) => s.id === service) ? service! : null;
  return (
    <BookingWizard
      services={offered.map(({ id, title, short, durationMin, priceInr, icon }) => ({
        id,
        title,
        short,
        durationMin,
        priceInr,
        icon,
      }))}
      initialService={initial}
    />
  );
}
