"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Check, Clock, Loader2, Lock, ShieldCheck } from "lucide-react";
import { Icon } from "@/components/Icon";
import { contact, formatInr } from "@/lib/site";

type ServiceLite = { id: string; title: string; short: string; durationMin: number; priceInr: number; icon: string };
type Step = "service" | "time" | "details";

type HoldResponse = {
  bookingId: string;
  status: string;
  holdMinutes: number;
  holdExpiresAt: string;
  order: { id: string; amount: number; currency: string; keyId: string | null } | null;
};

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open(): void; on(ev: string, cb: (r: unknown) => void): void };
  }
}

function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment window. Check your connection and try again."));
    document.body.appendChild(s);
  });
}

const tz = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
const noopSubscribe = () => () => {};
const holdIsLive = (expiresAtIso: string) => Date.parse(expiresAtIso) > Date.now();
const dayKey = (iso: string, zone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

type WizardProps = { services: ServiceLite[]; initialService: string | null };

/**
 * Cache Components keeps visited routes alive with React <Activity>, so without a key the wizard would
 * come back with the previous service, slot and form still filled in. `bfcacheId` changes on every fresh
 * push/replace (a link click) but not on browser back/forward, so a new visit starts clean while "Back"
 * still restores progress. It doesn't change on search-param-only navigations, so the service is in the key too.
 */
export function BookingWizard(props: WizardProps) {
  const { bfcacheId } = useRouter();
  return <Wizard key={`${bfcacheId}:${props.initialService ?? ""}`} {...props} />;
}

function Wizard({ services, initialService }: WizardProps) {
  const router = useRouter();
  const zone = useSyncExternalStore(noopSubscribe, tz, () => "Asia/Kolkata");
  const [step, setStep] = useState<Step>(initialService ? "time" : "service");
  const [serviceId, setServiceId] = useState<string | null>(initialService);
  // Slots are keyed by service + reload counter so "loading" is derived rather than set inside an effect.
  const [reload, setReload] = useState(0);
  const [slotData, setSlotData] = useState<{ key: string; slots: string[] } | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hold, setHold] = useState<HoldResponse | null>(null);
  const [demoPay, setDemoPay] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", childAge: "", concern: "" });

  const service = services.find((s) => s.id === serviceId) ?? null;
  const slotKey = serviceId ? `${serviceId}:${reload}` : null;
  const slots = slotData && slotData.key === slotKey ? slotData.slots : null;

  useEffect(() => {
    if (!serviceId || step !== "time" || !slotKey) return;
    let cancelled = false;
    fetch(`/api/slots?service=${encodeURIComponent(serviceId)}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        return data.slots as string[];
      })
      .then((s) => !cancelled && setSlotData({ key: slotKey, slots: s }))
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.message || "Could not load availability.");
        setSlotData({ key: slotKey, slots: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [serviceId, step, slotKey]);

  function refreshSlots() {
    setDay(null);
    setTime(null);
    setReload((r) => r + 1);
  }

  const byDay = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const s of slots ?? []) {
      const k = dayKey(s, zone);
      m.set(k, [...(m.get(k) ?? []), s]);
    }
    return m;
  }, [slots, zone]);

  const activeDay = day && byDay.has(day) ? day : ([...byDay.keys()][0] ?? null);

  const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en-IN", { timeZone: zone, ...opts }).format(new Date(iso));

  // ---- payment ----
  async function confirmPayment(bookingId: string, r: RazorpayResponse) {
    setBusy(true);
    const res = await fetch("/api/bookings/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, ...r }),
    });
    const data = await res.json();
    if (!res.ok) {
      setBusy(false);
      setError(data.error ?? "We couldn't verify the payment. If money was deducted, contact us and we'll sort it out.");
      return;
    }
    router.push(`/book/confirmed?id=${bookingId}`);
  }

  async function openCheckout(h: HoldResponse) {
    if (!h.order) return;
    if (!h.order.keyId) {
      setDemoPay(true);
      return;
    }
    try {
      await loadRazorpay();
    } catch (e) {
      setError((e as Error).message);
      return;
    }
    const rzp = new window.Razorpay!({
      key: h.order.keyId,
      order_id: h.order.id,
      amount: h.order.amount,
      currency: h.order.currency,
      name: "Parenting Made Easy",
      description: service?.title,
      image: "/images/mascot.jpg",
      prefill: { name: form.name, email: form.email, contact: form.phone },
      notes: { bookingId: h.bookingId },
      theme: { color: "#a3164f" },
      timeout: h.holdMinutes * 60,
      handler: (r: RazorpayResponse) => confirmPayment(h.bookingId, r),
      modal: { ondismiss: () => setBusy(false) },
    });
    rzp.on("payment.failed", () => setError("The payment didn't go through. You can try again while your slot is held."));
    rzp.open();
  }

  async function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!service || !time) return;
    // Re-use an unexpired hold if the parent closed the payment window and tries again.
    if (hold && holdIsLive(hold.holdExpiresAt)) return openCheckout(hold);

    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, serviceId: service.id, startTime: time, timezone: zone }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setStep("time");
          refreshSlots();
        }
        throw new Error(data.error);
      }
      const h = data as HoldResponse;
      if (!h.order) {
        router.push(`/book/confirmed?id=${h.bookingId}`);
        return;
      }
      setHold(h);
      setBusy(false);
      await openCheckout(h);
    } catch (err) {
      setBusy(false);
      setError((err as Error).message || "Something went wrong. Please try again.");
    }
  }

  const stepIndex = { service: 0, time: 1, details: 2 }[step];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="card min-w-0 p-5 sm:p-8">
        <Progress index={stepIndex} />

        {error && (
          <p role="alert" className="mt-6 rounded-2xl bg-blush px-4 py-3 text-sm font-semibold text-brand">
            {error}
          </p>
        )}

        {step === "service" && (
          <div className="mt-8">
            <h2 className="text-xl font-bold text-plum">Which session would you like?</h2>
            <div className="mt-5 grid gap-3">
              {services.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setServiceId(s.id);
                    setDay(null);
                    setTime(null);
                    setError(null);
                    setHold(null);
                    setStep("time");
                  }}
                  className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition hover:border-rose-light hover:bg-blush-soft ${
                    s.id === serviceId ? "border-rose bg-blush-soft" : "border-line"
                  }`}
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-blush text-brand">
                    <Icon name={s.icon} className="size-6" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-plum">{s.title}</span>
                    <span className="block text-sm text-muted">{s.short}</span>
                  </span>
                  <span className="shrink-0 text-right text-sm">
                    <span className="block font-bold text-brand">{formatInr(s.priceInr)}</span>
                    <span className="text-muted">{s.durationMin} min</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === "time" && service && (
          <div className="mt-8">
            <BackButton onClick={() => setStep("service")} />
            <h2 className="mt-3 text-xl font-bold text-plum">Pick a date and time</h2>
            <p className="mt-1 text-sm text-muted">Times shown in {zone.replace("_", " ")}.</p>

            {slots === null ? (
              <div className="flex items-center gap-2 py-16 text-muted">
                <Loader2 className="size-5 animate-spin" aria-hidden /> Checking Priti&apos;s calendar…
              </div>
            ) : byDay.size === 0 ? (
              <p className="py-12 text-muted">No open slots in the next few weeks. Please message us on {contact.channel}.</p>
            ) : (
              <>
                <div className="-mx-1 mt-5 flex gap-2 overflow-x-auto px-1 pb-2" role="listbox" aria-label="Dates">
                  {[...byDay.keys()].map((k) => {
                    const first = byDay.get(k)![0];
                    const active = k === activeDay;
                    return (
                      <button
                        key={k}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => {
                          setDay(k);
                          setTime(null);
                        }}
                        className={`flex w-16 shrink-0 flex-col items-center rounded-2xl border py-3 transition ${
                          active ? "border-brand bg-brand text-white" : "border-line bg-white hover:border-rose-light"
                        }`}
                      >
                        <span className="text-xs font-semibold uppercase opacity-80">{fmt(first, { weekday: "short" })}</span>
                        <span className="text-xl font-bold">{fmt(first, { day: "numeric" })}</span>
                        <span className="text-xs opacity-80">{fmt(first, { month: "short" })}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {(activeDay ? byDay.get(activeDay) ?? [] : []).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTime(t)}
                      aria-pressed={t === time}
                      className={`rounded-xl border px-2 py-2.5 text-sm font-semibold transition ${
                        t === time ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-rose-light"
                      }`}
                    >
                      {fmt(t, { hour: "numeric", minute: "2-digit" })}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={!time}
                  onClick={() => {
                    setHold(null);
                    setError(null);
                    setStep("details");
                  }}
                  className="btn-primary mt-8 w-full sm:w-auto"
                >
                  Continue
                </button>
              </>
            )}
          </div>
        )}

        {step === "details" && service && time && (
          <form className="mt-8" onSubmit={submitDetails}>
            <BackButton onClick={() => setStep("time")} />
            <h2 className="mt-3 text-xl font-bold text-plum">Your details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Your name" required>
                <input className="field" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Email" required>
                <input className="field" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="Phone / WhatsApp" required>
                <input className="field" type="tel" required autoComplete="tel" placeholder="+91" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </Field>
              <Field label="Child's age">
                <input className="field" placeholder="e.g. 4 years" value={form.childAge} onChange={(e) => setForm({ ...form, childAge: e.target.value })} />
              </Field>
              <div className="sm:col-span-2">
                <Field label="What would you like help with?">
                  <textarea
                    className="field min-h-28"
                    placeholder="A few lines about what's happening helps Priti prepare."
                    value={form.concern}
                    onChange={(e) => setForm({ ...form, concern: e.target.value })}
                  />
                </Field>
              </div>
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs text-muted">
              <Lock className="size-3.5" aria-hidden /> Your details are only shared with Priti, to prepare for your session.
            </p>
            <button type="submit" disabled={busy} className="btn-primary mt-6 w-full sm:w-auto">
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              {service.priceInr === 0 ? "Confirm booking" : `Pay ${formatInr(service.priceInr)} & confirm`}
            </button>
            {hold && <HoldTimer expiresAt={Date.parse(hold.holdExpiresAt)} />}
          </form>
        )}
      </div>

      <Summary service={service} time={time} fmt={fmt} />

      {demoPay && hold?.order && (
        <DemoPayment
          amount={hold.order.amount / 100}
          onCancel={() => setDemoPay(false)}
          onPay={() => {
            setDemoPay(false);
            confirmPayment(hold.bookingId, {
              razorpay_order_id: hold.order!.id,
              razorpay_payment_id: `demo_pay_${Date.now()}`,
              razorpay_signature: "demo",
            });
          }}
        />
      )}
    </div>
  );
}

function Progress({ index }: { index: number }) {
  const labels = ["Session", "Date & time", "Details & payment"];
  return (
    <ol className="flex items-center gap-2 text-xs font-bold sm:text-sm">
      {labels.map((l, i) => (
        <li key={l} className="flex flex-1 items-center gap-2">
          <span
            className={`grid size-7 shrink-0 place-items-center rounded-full ${
              i < index ? "bg-brand text-white" : i === index ? "bg-blush text-brand ring-2 ring-brand" : "bg-blush-soft text-muted"
            }`}
          >
            {i < index ? <Check className="size-4" aria-hidden /> : i + 1}
          </span>
          <span className={`hidden sm:inline ${i === index ? "text-plum" : "text-muted"}`}>{l}</span>
          {i < labels.length - 1 && <span className="h-px flex-1 bg-line" />}
        </li>
      ))}
    </ol>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-brand">
      <ArrowLeft className="size-4" aria-hidden /> Back
    </button>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-ink">
        {label} {required && <span className="text-rose">*</span>}
      </span>
      {children}
    </label>
  );
}

function HoldTimer({ expiresAt }: { expiresAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, expiresAt - now);
  const mm = Math.floor(left / 60000);
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");
  return (
    <p className="mt-4 text-sm text-muted">
      {left > 0 ? (
        <>
          Your slot is held for <strong className="text-brand">{mm}:{ss}</strong>. Complete payment to confirm it.
        </>
      ) : (
        "Your hold has expired. Please go back and pick a time again."
      )}
    </p>
  );
}

function Summary({
  service,
  time,
  fmt,
}: {
  service: ServiceLite | null;
  time: string | null;
  fmt: (iso: string, o: Intl.DateTimeFormatOptions) => string;
}) {
  return (
    <aside className="card h-fit p-6 lg:sticky lg:top-24">
      <p className="text-xs font-bold tracking-[0.14em] text-rose uppercase">Your booking</p>
      {service ? (
        <>
          <p className="mt-3 font-serif text-lg font-bold text-plum">{service.title}</p>
          <ul className="mt-4 space-y-2 text-sm text-ink">
            <li className="flex items-center gap-2">
              <Clock className="size-4 text-rose" aria-hidden /> {service.durationMin} minutes, online
            </li>
            {time && (
              <li className="flex items-center gap-2">
                <CalendarDays className="size-4 text-rose" aria-hidden />
                {fmt(time, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
              </li>
            )}
          </ul>
          <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
            <span className="text-sm text-muted">Total</span>
            <span className="text-lg font-bold text-brand">{formatInr(service.priceInr)}</span>
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-muted">Choose a session to get started.</p>
      )}
      <p className="mt-5 flex items-start gap-2 text-xs text-muted">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden /> Secure payment by Razorpay: UPI, cards &
        netbanking.
      </p>
    </aside>
  );
}

function DemoPayment({ amount, onPay, onCancel }: { amount: number; onPay: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-plum/40 p-4" role="dialog" aria-modal aria-label="Demo payment">
      <div className="card w-full max-w-sm p-6 text-center">
        <p className="text-xs font-bold tracking-[0.14em] text-rose uppercase">Demo payment</p>
        <p className="mt-3 font-serif text-3xl font-bold text-plum">{formatInr(amount)}</p>
        <p className="mt-2 text-sm text-muted">Razorpay keys aren&apos;t configured, so no money is charged.</p>
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="button" onClick={onPay} className="btn-primary flex-1">
            Simulate success
          </button>
        </div>
      </div>
    </div>
  );
}
