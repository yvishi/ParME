import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Availability",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-gradient-to-b from-blush-soft to-transparent">
      <div className="mx-auto max-w-3xl px-4 pt-12 pb-16 sm:px-6">{children}</div>
    </div>
  );
}
