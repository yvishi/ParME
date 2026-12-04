import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Award, CalendarCheck, Check, Clock, Heart, ShieldCheck, Sparkles } from "lucide-react";
import { ContactIcon, Icon } from "@/components/Icon";
import { Gallery } from "@/components/Gallery";
import { Reviews } from "@/components/Reviews";
import { contact, credentials, faqs, formatInr, listedServices, problems, site, steps } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Hero />
      <CredentialStrip />
      <Concerns />
      <About />
      <Services />
      <HowItWorks />
      <Reviews />
      <Gallery />
      <SmartStudio />
      <Faq />
      <ClosingCta />
    </>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_85%_10%,#fbd3e3_0%,transparent_60%),radial-gradient(50%_50%_at_0%_100%,#fde7ef_0%,transparent_70%)]"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-16 sm:px-6 md:grid-cols-[1.1fr_0.9fr] md:pt-20 md:pb-24">
        <div>
          <span className="eyebrow">
            <Heart className="size-3.5 fill-current" aria-hidden /> {site.role}
          </span>
          <h1 className="mt-6 font-serif text-4xl leading-[1.1] font-bold text-plum sm:text-5xl lg:text-6xl">
            Parenting, made <span className="text-rose italic">a little easier.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
            Tantrums, picky eating, screen time, shyness, starting school. With 30+ years in early childhood
            education, Priti Bansal helps parents of children under 10 understand what&apos;s really going on and what
            to do next.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/book" className="btn-primary">
              Book a session <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/book?service=discovery-call" className="btn-secondary">
              Free 15-min discovery call
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink/80">
            {["Online sessions", "Confidential", "UPI, cards & netbanking"].map((t) => (
              <li key={t} className="inline-flex items-center gap-2">
                <Check className="size-4 text-rose" aria-hidden /> {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-sm">
          <div className="absolute -inset-3 rotate-3 rounded-[2.5rem] bg-gradient-to-br from-petal to-blush" aria-hidden />
          <div className="relative overflow-hidden rounded-[2.25rem] border-4 border-white shadow-soft">
            <Image
              src="/images/priti.jpg"
              alt="Priti Bansal, parent and child counsellor"
              width={300}
              height={420}
              priority
              className="aspect-[5/7] w-full object-cover"
            />
          </div>
          <div className="absolute -bottom-6 -left-4 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-card sm:-left-10">
            <span className="grid size-10 place-items-center rounded-full bg-blush text-brand">
              <Award className="size-5" aria-hidden />
            </span>
            <span className="text-sm leading-tight">
              <strong className="block text-plum">30+ years</strong>
              <span className="text-muted">early childhood education</span>
            </span>
          </div>
          <Sparkles className="absolute -top-4 -right-2 size-8 text-rose-light" aria-hidden />
        </div>
      </div>
    </section>
  );
}

function CredentialStrip() {
  return (
    <section aria-label="Credentials" className="border-y border-line bg-white">
      <dl className="mx-auto grid max-w-6xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4">
        {credentials.map((c) => (
          <div key={c.label} className="px-2 text-center">
            <dt className="sr-only">{c.label}</dt>
            <dd className="font-serif text-3xl font-bold text-brand">{c.value}</dd>
            <dd className="mt-1 text-sm text-muted">{c.label}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SectionHeading({ eyebrow, title, body }: { eyebrow: string; title: string; body?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <span className="eyebrow">{eyebrow}</span>
      <h2 className="section-title mt-4">{title}</h2>
      {body && <p className="mt-4 text-lg leading-relaxed text-muted">{body}</p>}
    </div>
  );
}

function Concerns() {
  return (
    <section id="concerns" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
      <SectionHeading
        eyebrow="Sound familiar?"
        title="You're not the only parent facing this"
        body="Every child is different, but many of the struggles are the same. These are the concerns parents bring to Priti most often."
      />
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {problems.map((p) => (
          <Link
            key={p.title}
            href={`/book?service=${p.service}`}
            className="card group flex flex-col p-6 transition hover:-translate-y-1 hover:border-petal"
          >
            <span className="grid size-12 place-items-center rounded-2xl bg-blush text-brand transition group-hover:bg-brand group-hover:text-white">
              <Icon name={p.icon} className="size-6" />
            </span>
            <h3 className="mt-5 text-lg font-bold text-plum">{p.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{p.body}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-rose">
              Get help <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function About() {
  return (
    <section id="about" className="bg-gradient-to-b from-blush-soft to-white">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 md:grid-cols-2 md:py-28">
        <div className="order-2 md:order-1">
          <span className="eyebrow">About Priti</span>
          <h2 className="section-title mt-4">A mother of three who built a gentler kind of preschool</h2>
          <div className="mt-6 space-y-4 text-lg leading-relaxed text-muted">
            <p>
              As a mother of three, Priti saw how preschools around her treated every child the same way, and
              too often kept them in line with scolding and fear. She felt strongly that young children deserve
              better, so she started her own preschool: Smart Kids Academy.
            </p>
            <p>
              At Smart Kids Academy, children are nurtured with love and understood as individuals. Priti and her
              team take the time to get to know each child and patiently adapt how they teach to suit them. For more
              than 30 years it has been a trusted name in early education, and a rock-solid foundation for children
              going on to the leading schools nearby.
            </p>
            <p>
              Today Priti also guides parents of children under 10 through early development, and supports children
              with social, behavioural and nutrition counselling. Her approach is warm, practical and free of
              judgement: you leave every session knowing what to try next.
            </p>
          </div>
          <ul className="mt-8 space-y-4">
            {[
              "Founder & owner of Smart Kids Academy preschool",
              "30+ years in preschool & early childhood education",
              "Mother of three",
              "Parent & child development mentor",
              "Founder of Smart Studio: dance, cultural & sports workshops",
            ].map((item) => (
              <li key={item} className="flex gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand text-white">
                  <Check className="size-3.5" aria-hidden />
                </span>
                <span className="font-semibold text-ink">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="order-1 md:order-2">
          <div className="card relative p-8 sm:p-10">
            <Heart className="absolute top-6 right-6 size-8 text-petal" aria-hidden />
            <Image
              src="/images/mascot.jpg"
              alt="Smart Kids Academy mascot"
              width={190}
              height={205}
              className="mx-auto h-36 w-auto"
            />
            <blockquote className="mt-6 text-center font-serif text-2xl leading-snug text-plum italic">
              Guiding parents of children under 10 through early development, and supporting kids with social,
              behavioural and nutrition counselling.
            </blockquote>
            <p className="mt-4 text-center text-sm font-bold tracking-[0.14em] text-rose uppercase">
              Priti Bansal · Founder, Smart Kids Academy
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
      <SectionHeading
        eyebrow="Services"
        title="Support for every stage of the early years"
        body="Book a private online session, or bring Priti to your school or parent group."
      />
      <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {listedServices.map((s) => (
          <article key={s.id} className="card flex flex-col p-7">
            <div className="flex items-start justify-between gap-4">
              <span className="grid size-14 place-items-center rounded-full bg-blush text-brand">
                <Icon name={s.icon} className="size-7" />
              </span>
              {s.bookable && (
                <span className="rounded-full bg-blush-soft px-3 py-1 text-sm font-bold text-brand">
                  {formatInr(s.priceInr)}
                </span>
              )}
            </div>
            <h3 className="mt-5 font-serif text-xl font-bold text-plum">{s.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{s.description}</p>
            <ul className="mt-5 space-y-2 text-sm">
              {s.points.map((p) => (
                <li key={p} className="flex items-center gap-2 text-ink">
                  <Check className="size-4 shrink-0 text-rose" aria-hidden /> {p}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-6">
              {s.bookable ? (
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted">
                    <Clock className="size-4" aria-hidden /> {s.durationMin} min
                  </span>
                  <Link href={`/book?service=${s.id}`} className="btn-primary px-5 py-2.5 text-sm">
                    Book
                  </Link>
                </div>
              ) : (
                <a href={contact.href} target="_blank" rel="noopener" className="btn-secondary w-full text-sm">
                  <ContactIcon className="size-4" /> Enquire on {contact.channel}
                </a>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
        <SectionHeading eyebrow="How it works" title="Booking takes about two minutes" />
        <ol className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-3xl bg-blush-soft p-7">
              <span className="font-serif text-5xl font-bold text-petal">{i + 1}</span>
              <h3 className="mt-3 text-lg font-bold text-plum">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-5 text-brand" aria-hidden /> Payments secured by Razorpay
          </span>
          <span className="inline-flex items-center gap-2">
            <CalendarCheck className="size-5 text-brand" aria-hidden /> Instant calendar confirmation
          </span>
        </div>
      </div>
    </section>
  );
}

function SmartStudio() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-20 sm:px-6 md:pt-28">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-rose to-brand p-8 text-white sm:p-12">
        <div aria-hidden className="absolute -top-16 -right-16 size-64 rounded-full bg-white/10" />
        <div aria-hidden className="absolute -bottom-20 left-1/3 size-48 rounded-full bg-white/10" />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold tracking-[0.16em] text-petal uppercase">Also founded by Priti</p>
          <h2 className="mt-3 font-serif text-3xl font-bold sm:text-4xl">Smart Studio</h2>
          <p className="mt-4 text-lg leading-relaxed text-white/85">
            Dance, cultural and sports workshops designed for early childhood development, because confidence, rhythm
            and teamwork are learned through play.
          </p>
          <a href={contact.href} target="_blank" rel="noopener" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-semibold text-brand transition hover:bg-blush">
            <ContactIcon className="size-4" /> Ask about workshops
          </a>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 md:py-28">
      <SectionHeading eyebrow="FAQ" title="Questions parents ask" />
      <div className="mt-12 space-y-3">
        {faqs.map((f) => (
          <details key={f.q} className="card group p-0 [&_summary::-webkit-details-marker]:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 font-bold text-plum">
              {f.q}
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-blush text-brand transition group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="px-6 pb-6 leading-relaxed text-muted">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="card flex flex-col items-center gap-6 px-6 py-14 text-center">
        <h2 className="section-title max-w-2xl">Ready to talk about what&apos;s happening at home?</h2>
        <p className="max-w-xl text-lg text-muted">
          Start with a free 15-minute discovery call. Priti will listen and suggest the right next step for your family.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/book?service=discovery-call" className="btn-primary">
            Book a free call <ArrowRight className="size-4" aria-hidden />
          </Link>
          <a href={contact.href} target="_blank" rel="noopener" className="btn-secondary">
            <ContactIcon className="size-4" /> Message Priti on {contact.channel}
          </a>
        </div>
      </div>
    </section>
  );
}
