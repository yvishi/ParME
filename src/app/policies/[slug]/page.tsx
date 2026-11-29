import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { contact, site } from "@/lib/site";

const reachUs = site.phone ? `on ${site.phone}` : `by message on ${contact.channel} (@${site.instagram})`;

// TODO(client): have these reviewed before launch. Razorpay requires Privacy, Terms and Refund pages to be live.
const updated = "27 November 2026";

const policies: Record<string, { title: string; sections: { h: string; p: string }[] }> = {
  privacy: {
    title: "Privacy Policy",
    sections: [
      { h: "What we collect", p: "When you book a session we collect your name, email, phone number, your child's age and anything you choose to tell us about your concern. Payments are processed by Razorpay; we never see or store your card or bank details." },
      { h: "How we use it", p: "Your details are used only to schedule and prepare for your session, send confirmations and reminders, and contact you about your booking. We do not sell or share your information for marketing." },
      { h: "Who we share it with", p: "We use trusted service providers to run this website: Razorpay (payments), Google (Calendar, Meet and Gmail, for scheduling, video sessions and emails), and our hosting and database providers. Each receives only what it needs to provide its service." },
      { h: "Confidentiality", p: "Everything discussed in a session is confidential, except where there is a concern for a child's safety or where disclosure is required by law." },
      { h: "Your choices", p: `You can ask us to see, correct or delete your information at any time by contacting us ${reachUs}.` },
    ],
  },
  terms: {
    title: "Terms of Service",
    sections: [
      { h: "Our services", p: `${site.name} provides parenting guidance, child behavioural and social support, early development and nutrition guidance, and school readiness sessions. Sessions are educational and supportive in nature and are not a substitute for medical, psychiatric or emergency care.` },
      { h: "Bookings", p: "A booking is confirmed once payment is complete and you receive a confirmation. Please join on time; sessions end at the scheduled time even if started late." },
      { h: "Payments", p: "All prices are in Indian Rupees (INR) and include applicable taxes unless stated otherwise. Payments are processed securely by Razorpay." },
      { h: "Conduct", p: "We may decline or end a session if behaviour is abusive or unsafe." },
      { h: "Contact", p: `Questions about these terms can be sent to us ${reachUs}.` },
    ],
  },
  refunds: {
    title: "Cancellation & Refund Policy",
    sections: [
      { h: "Rescheduling", p: "You can reschedule free of charge up to 24 hours before your session using the link in your confirmation email." },
      { h: "Cancellations by you", p: "Cancel at least 24 hours before your session for a full refund. Cancellations within 24 hours, or missed sessions, are not refundable, but we will try to offer another time." },
      { h: "Cancellations by us", p: "If we need to cancel, you can choose a new time or a full refund." },
      { h: "How refunds are paid", p: "Refunds are issued to the original payment method through Razorpay and usually reach you within 5–7 working days." },
      { h: "Payment issues", p: `If money was deducted but you did not receive a confirmation, contact us ${reachUs} with your payment reference and we will resolve it promptly.` },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(policies).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = policies[(await params).slug];
  return { title: p?.title };
}

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const policy = policies[(await params).slug];
  if (!policy) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="font-serif text-4xl font-bold text-plum">{policy.title}</h1>
      <p className="mt-2 text-sm text-muted">Last updated {updated}</p>
      <div className="mt-10 space-y-8">
        {policy.sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-lg font-bold text-plum">{s.h}</h2>
            <p className="mt-2 leading-relaxed text-ink/85">{s.p}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
