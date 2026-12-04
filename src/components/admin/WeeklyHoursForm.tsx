"use client";

import { useActionState, useState } from "react";
import { Copy, Loader2, Plus, X } from "lucide-react";
import { saveWeekly } from "@/app/admin/actions";
import { Notice } from "./Notice";

type Range = { start: string; end: string };
type Day = { code: string; label: string };

const NEW_RANGE: Range = { start: "10:00", end: "13:00" };

export function WeeklyHoursForm({ days, initial }: { days: readonly Day[]; initial: Record<string, Range[]> }) {
  const [weekly, setWeekly] = useState(initial);
  const [state, action, pending] = useActionState(saveWeekly, null);

  const setDay = (code: string, ranges: Range[]) => setWeekly((w) => ({ ...w, [code]: ranges }));
  const update = (code: string, i: number, patch: Partial<Range>) =>
    setDay(code, weekly[code].map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const addAfter = (code: string) => {
    const last = weekly[code].at(-1);
    // Suggest the afternoon once the morning is filled.
    setDay(code, [...weekly[code], last ? { start: last.end < "16:00" ? "16:00" : last.end, end: last.end < "16:00" ? "19:00" : "20:00" } : NEW_RANGE]);
  };
  const copyToWeekdays = (code: string) =>
    setWeekly((w) => ({ ...w, ...Object.fromEntries(["MO", "TU", "WE", "TH", "FR"].map((d) => [d, w[code].map((r) => ({ ...r }))])) }));

  return (
    <form action={action}>
      <input type="hidden" name="weekly" value={JSON.stringify(weekly)} />
      <ul className="divide-y divide-line">
        {days.map((d) => {
          const ranges = weekly[d.code];
          const on = ranges.length > 0;
          return (
            <li key={d.code} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start">
              <label className="flex w-40 shrink-0 items-center gap-3 pt-2 font-semibold text-ink">
                <input
                  type="checkbox"
                  className="size-5 accent-brand"
                  checked={on}
                  onChange={(e) => setDay(d.code, e.target.checked ? [NEW_RANGE] : [])}
                />
                {d.label}
              </label>
              <div className="flex-1 space-y-2">
                {!on && <p className="pt-2 text-sm text-muted">Not available</p>}
                {ranges.map((r, i) => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      step={900}
                      className="field w-32"
                      aria-label={`${d.label} from`}
                      value={r.start}
                      onChange={(e) => update(d.code, i, { start: e.target.value })}
                    />
                    <span className="text-muted">to</span>
                    <input
                      type="time"
                      step={900}
                      className="field w-32"
                      aria-label={`${d.label} to`}
                      value={r.end}
                      onChange={(e) => update(d.code, i, { end: e.target.value })}
                    />
                    <button
                      type="button"
                      className="rounded-full p-2 text-muted hover:bg-blush hover:text-brand"
                      aria-label={`Remove this time on ${d.label}`}
                      onClick={() => setDay(d.code, ranges.filter((_, j) => j !== i))}
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </div>
                ))}
                {on && (
                  <div className="flex flex-wrap gap-4 pt-1 text-sm">
                    <button type="button" className="inline-flex items-center gap-1 font-semibold text-brand" onClick={() => addAfter(d.code)}>
                      <Plus className="size-4" aria-hidden /> Add another time
                    </button>
                    <button type="button" className="inline-flex items-center gap-1 text-muted hover:text-brand" onClick={() => copyToWeekdays(d.code)}>
                      <Copy className="size-4" aria-hidden /> Use these times Monday–Friday
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 space-y-4">
        <button className="btn-primary" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save weekly hours
        </button>
        <Notice state={state} />
      </div>
    </form>
  );
}
