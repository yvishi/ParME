import { Quote, Star } from "lucide-react";
import { reviews, type Review } from "@/lib/reviews";

function Stars({ rating }: { rating: number }) {
  return (
    <div role="img" aria-label={`${rating} out of 5 stars`} className="flex gap-0.5">
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          aria-hidden
          className={i < rating ? "size-4 fill-rose text-rose" : "size-4 fill-blush text-petal"}
        />
      ))}
    </div>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter((part) => /^[A-Za-z]/.test(part))
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="card relative flex h-full flex-col p-7 transition hover:-translate-y-1 hover:border-petal">
      <Quote aria-hidden className="absolute top-6 right-6 size-8 text-petal" />
      <Stars rating={review.rating} />
      <blockquote className="mt-4 flex-1 font-serif text-lg leading-relaxed text-plum italic">
        &ldquo;{review.quote}&rdquo;
      </blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-5">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center rounded-full bg-blush font-bold text-brand"
        >
          {initials(review.name)}
        </span>
        <span className="min-w-0 text-sm leading-tight">
          <strong className="block text-plum">{review.name}</strong>
          <span className="text-muted">
            {review.child} · {review.city}
          </span>
        </span>
      </figcaption>
      <span className="mt-4 self-start rounded-full bg-blush-soft px-3 py-1 text-xs font-bold text-brand">
        {review.serviceLabel}
      </span>
    </figure>
  );
}

export function Reviews() {
  return (
    <section id="reviews" className="bg-gradient-to-b from-white to-blush-soft">
      <div className="mx-auto max-w-6xl py-20 md:py-28">
        <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
          <span className="eyebrow">Kind words</span>
          <h2 className="section-title mt-4">What parents say</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            Families who brought their questions to Priti, and the changes they noticed at home.
          </p>
        </div>
        {/* Mobile: swipeable row with snap. sm and up: card grid. */}
        <ul
          aria-label="Parent reviews"
          className="mt-14 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 pt-2 pb-6 [scrollbar-width:none] sm:grid sm:snap-none sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-6 sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden"
        >
          {reviews.map((r) => (
            <li key={r.name} className="w-[85%] shrink-0 snap-start sm:w-auto">
              <ReviewCard review={r} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
