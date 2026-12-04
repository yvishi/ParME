import { redirect } from "next/navigation";
import { emailFromLoginToken, startSession } from "@/lib/admin-auth";

/** The link in the sign-in email lands here: a valid token starts a 30-day session. */
export async function GET(request: Request) {
  const email = emailFromLoginToken(new URL(request.url).searchParams.get("t") ?? undefined);
  if (!email) redirect("/admin/login?expired=1");
  await startSession(email);
  redirect("/admin");
}
