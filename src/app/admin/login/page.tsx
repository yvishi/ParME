import { Suspense } from "react";
import { LoginForm } from "@/components/admin/LoginForm";
import { adminEnabled } from "@/lib/admin-auth";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  return (
    <>
      <span className="eyebrow">Availability</span>
      <h1 className="mt-4 font-serif text-3xl font-bold text-plum sm:text-4xl">Sign in</h1>
      <p className="mt-3 text-muted">Enter your email and we&apos;ll send you a link to open your availability page.</p>
      <div className="card mt-8 p-6 sm:p-8">
        {adminEnabled() ? (
          <Suspense fallback={null}>
            <ExpiredNote searchParams={searchParams} />
            <LoginForm />
          </Suspense>
        ) : (
          <p className="text-muted">The availability page isn&apos;t switched on yet.</p>
        )}
      </div>
    </>
  );
}

async function ExpiredNote({ searchParams }: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await searchParams;
  if (!expired) return null;
  return (
    <p className="mb-5 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
      That link has expired or was already replaced. Ask for a new one below.
    </p>
  );
}
