import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2, LogOut, Trash2 } from "lucide-react";
import { AddOpenTimeForm, AddTimeOffForm } from "@/components/admin/AddForms";
import { WeeklyHoursForm } from "@/components/admin/WeeklyHoursForm";
import { currentAdmin } from "@/lib/admin-auth";
import { availabilityReady, DAYS, getOpenTimes, getTimeOff, getWeeklyHours, todayIST } from "@/lib/availability";
import { removeExtra, removeOff, signOut } from "./actions";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="card flex items-center gap-2 p-8 text-muted">
          <Loader2 className="size-5 animate-spin" aria-hidden /> Loading your calendar…
        </div>
      }
    >
      <Availability />
    </Suspense>
  );
}

const dayFmt = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
const prettyDate = (d: string) => dayFmt.format(new Date(`${d}T00:00:00Z`));
const prettyTime = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
};

async function Availability() {
  const admin = await currentAdmin();
  if (!admin) redirect("/admin/login");

  if (!availabilityReady()) {
    return <p className="card p-8 text-muted">Your Google Calendar isn&apos;t connected yet, so availability can&apos;t be changed here.</p>;
  }

  const [weekly, openTimes, timeOff] = await Promise.all([getWeeklyHours(), getOpenTimes(), getTimeOff()]);
  const today = todayIST();

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="eyebrow">Availability</span>
          <h1 className="mt-4 font-serif text-3xl font-bold text-plum sm:text-4xl">When can parents book you?</h1>
          <p className="mt-3 text-muted">
            Parents can only pick times inside these hours. Anything already on your Google Calendar, including booked
            sessions, is skipped automatically. All times are India time (IST).
          </p>
        </div>
        <form action={signOut}>
          <button className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand">
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </form>
      </div>

      <section className="card mt-8 p-6 sm:p-8">
        <h2 className="font-serif text-xl font-bold text-plum">Weekly hours</h2>
        <p className="mt-1 text-sm text-muted">Your usual hours. They repeat every week until you change them.</p>
        <WeeklyHoursForm days={DAYS} initial={weekly} />
      </section>

      <section className="card mt-6 p-6 sm:p-8">
        <h2 className="font-serif text-xl font-bold text-plum">Time off</h2>
        <p className="mt-1 text-sm text-muted">Holidays or busy days. Nobody can book on these dates, whatever your weekly hours say.</p>
        {timeOff.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
            {timeOff.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span>
                  <span className="font-semibold text-ink">
                    {prettyDate(t.from)}
                    {t.to !== t.from && ` – ${prettyDate(t.to)}`}
                  </span>
                  {t.note && <span className="text-muted"> · {t.note}</span>}
                </span>
                <form action={removeOff}>
                  <input type="hidden" name="id" value={t.id} />
                  <button className="rounded-full p-2 text-muted hover:bg-blush hover:text-brand" aria-label="Remove this time off">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5">
          <AddTimeOffForm today={today} />
        </div>
      </section>

      <section className="card mt-6 p-6 sm:p-8">
        <h2 className="font-serif text-xl font-bold text-plum">Extra open times</h2>
        <p className="mt-1 text-sm text-muted">One-off times outside your weekly hours, like a Saturday morning.</p>
        {openTimes.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
            {openTimes.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="font-semibold text-ink">
                  {prettyDate(o.date)}, {prettyTime(o.start)} – {prettyTime(o.end)}
                </span>
                <form action={removeExtra}>
                  <input type="hidden" name="id" value={o.id} />
                  <button className="rounded-full p-2 text-muted hover:bg-blush hover:text-brand" aria-label="Remove this open time">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5">
          <AddOpenTimeForm today={today} />
        </div>
      </section>

      <p className="mt-6 text-sm text-muted">Signed in as {admin}.</p>
    </>
  );
}
