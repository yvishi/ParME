// PLACEHOLDER REVIEWS: these are dummy testimonials for layout only.
// TODO(client): replace every entry with real, consented client reviews before launch.

export type Review = {
  /** Parent's first name + surname initial, e.g. "Ananya S." */
  name: string;
  city: string;
  /** Short context about the child, e.g. "Mum of a 4-year-old" */
  child: string;
  /** Service id from `services` in site.ts */
  serviceId: string;
  /** Short, client-facing label for the service */
  serviceLabel: string;
  rating: 4 | 5;
  quote: string;
};

export const reviews: Review[] = [
  {
    name: "Ananya S.",
    city: "Pune",
    child: "Mum of a 3-year-old",
    serviceId: "parent-counselling",
    serviceLabel: "Parent Counselling",
    rating: 5,
    quote:
      "The evening meltdowns were wearing us all down. Priti helped us spot the triggers and gave us a calm routine to follow. Within a few weeks our home felt peaceful again.",
  },
  {
    name: "Rohit M.",
    city: "Bengaluru",
    child: "Dad of a 5-year-old",
    serviceId: "nutrition-guidance",
    serviceLabel: "Nutrition Guidance",
    rating: 5,
    quote:
      "Dinner used to be a daily battle over vegetables. Priti's small, practical ideas took the pressure off, and our son now actually tries new foods on his own.",
  },
  {
    name: "Meera K.",
    city: "Jaipur",
    child: "Mum of a 7-year-old",
    serviceId: "parent-counselling",
    serviceLabel: "Parent Counselling",
    rating: 4,
    quote:
      "Taking the tablet away always ended in tears. We left with a screen-time plan our daughter agreed to, and she has rediscovered drawing and outdoor play.",
  },
  {
    name: "Farah A.",
    city: "Hyderabad",
    child: "Mum of a 6-year-old",
    serviceId: "behavioural-therapy",
    serviceLabel: "Behavioural & Social Support",
    rating: 5,
    quote:
      "My son was so shy he wouldn't speak to other kids at the park. Priti was gentle and patient with him, and he now has two good friends in class.",
  },
  {
    name: "Kavya R.",
    city: "Chennai",
    child: "Mum of a 3½-year-old",
    serviceId: "school-readiness",
    serviceLabel: "School Readiness",
    rating: 5,
    quote:
      "I was anxious about preschool drop-offs. Priti prepared both of us for it, and the first week went far more smoothly than I ever expected.",
  },
  {
    name: "Arjun & Neha T.",
    city: "Delhi",
    child: "Parents of a 4-year-old",
    serviceId: "discovery-call",
    serviceLabel: "Discovery Call",
    rating: 4,
    quote:
      "Even the free call was helpful. She listened without judging, explained what was normal for his age, and suggested a clear next step for us.",
  },
];
