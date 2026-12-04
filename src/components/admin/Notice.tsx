import { CircleAlert, CircleCheck } from "lucide-react";
import type { ActionState } from "@/app/admin/actions";

export function Notice({ state }: { state: ActionState }) {
  if (!state?.ok && !state?.error) return null;
  const ok = Boolean(state.ok);
  return (
    <p
      role="status"
      className={`flex items-start gap-2 rounded-2xl px-4 py-3 text-sm ${ok ? "bg-blush text-plum" : "bg-amber-50 text-amber-800"}`}
    >
      {ok ? <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden /> : <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />}
      {state.ok ?? state.error}
    </p>
  );
}
