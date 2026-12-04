"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { addExtra, addOff } from "@/app/admin/actions";
import { Notice } from "./Notice";

/** Clears the form after a successful save so it's ready for the next entry. */
function useResetOnSuccess(ok: string | undefined) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (ok) ref.current?.reset();
  }, [ok]);
  return ref;
}

export function AddOpenTimeForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(addExtra, null);
  const ref = useResetOnSuccess(state?.ok);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="text-sm font-semibold text-ink">Date</span>
          <input className="field mt-1 w-44" type="date" name="date" min={today} required />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">From</span>
          <input className="field mt-1 w-32" type="time" step={900} name="start" defaultValue="10:00" required />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">To</span>
          <input className="field mt-1 w-32" type="time" step={900} name="end" defaultValue="13:00" required />
        </label>
        <button className="btn-secondary" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Add
        </button>
      </div>
      <Notice state={state} />
    </form>
  );
}

export function AddTimeOffForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(addOff, null);
  const ref = useResetOnSuccess(state?.ok);
  return (
    <form ref={ref} action={action} className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="block">
          <span className="text-sm font-semibold text-ink">From</span>
          <input className="field mt-1 w-44" type="date" name="from" min={today} required />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">To (optional)</span>
          <input className="field mt-1 w-44" type="date" name="to" min={today} />
        </label>
        <label className="block flex-1">
          <span className="text-sm font-semibold text-ink">Note (optional)</span>
          <input className="field mt-1" name="note" maxLength={60} placeholder="e.g. Family trip" />
        </label>
        <button className="btn-secondary" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Block dates
        </button>
      </div>
      <Notice state={state} />
    </form>
  );
}
