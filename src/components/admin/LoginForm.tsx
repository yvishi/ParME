"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { requestLoginLink } from "@/app/admin/actions";
import { Notice } from "./Notice";

export function LoginForm() {
  const [state, action, pending] = useActionState(requestLoginLink, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-semibold text-ink">Your email</span>
        <input className="field mt-1" type="email" name="email" required autoComplete="email" placeholder="you@gmail.com" />
      </label>
      <button className="btn-primary" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" aria-hidden />} Email me a sign-in link
      </button>
      <Notice state={state} />
    </form>
  );
}
