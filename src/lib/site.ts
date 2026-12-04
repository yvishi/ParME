// All client-facing content lives here so it can be edited without touching layout code.
// Items marked TODO(client) need confirmation from Priti before launch.

export const site = {
  name: "Priti Bansal",
  brand: "Parenting Made Easy",
  role: "Parent & Child Counsellor",
  tagline: "Calm, practical guidance for parents of children under 10.",
  // Phone number hidden from the site for now. To restore, set these back to:
  //   phone: "+91 91655 06249", phoneHref: "tel:+919165506249",
  //   whatsappHref: "https://wa.me/919165506249?text=" + encodeURIComponent("Hi Priti, I'd like to know more about your parenting sessions."),
  phone: "",
  phoneHref: "",
  whatsappHref: "",
  instagram: "parentingmadeeasybypriti",
  instagramHref: "https://www.instagram.com/parentingmadeeasybypriti/",
  // TODO(client): add these once available
  email: "",
  facebookHref: "",
  linkedinHref: "",
  city: "India", // TODO(client): city for the footer / policies
  timezone: "Asia/Kolkata",
};

// Where "message Priti" buttons point: WhatsApp when a number is set, otherwise Instagram.
export const contact = site.whatsappHref
  ? { channel: "WhatsApp" as const, href: site.whatsappHref }
  : { channel: "Instagram" as const, href: site.instagramHref };

export const credentials = [
  { value: "30+", label: "years in preschool & early childhood education" },
  { value: "Founder", label: "Smart Kids Academy preschool" },
  { value: "Under 10", label: "the age group she specialises in" },
  { value: "Mother of 3", label: "she has raised three children herself" },
];

export type Problem = { title: string; body: string; icon: string; service: string };

export const problems: Problem[] = [
  {
    title: "Tantrums & meltdowns",
    body: "Daily power struggles, crying spells and outbursts that leave everyone exhausted.",
    icon: "Flame",
    service: "behavioural-support",
  },
  {
    title: "Screen time battles",
    body: "Phones and tablets that are hard to take away, and a child who seems bored without them.",
    icon: "Smartphone",
    service: "parent-counselling",
  },
  {
    title: "Picky eating & nutrition",
    body: "Mealtimes that turn into negotiations, or worry that your child isn't eating well enough.",
    icon: "Apple",
    service: "nutrition-guidance",
  },
  {
    title: "Shyness & making friends",
    body: "A child who struggles to join in, share, or speak up with other children and adults.",
    icon: "Users",
    service: "behavioural-support",
  },
  {
    title: "Starting school",
    body: "Separation anxiety, settling in, and not knowing if your child is ready for the classroom.",
    icon: "School",
    service: "school-readiness",
  },
  {
    title: "Sleep & routines",
    body: "Bedtimes that stretch for hours, and mornings that start in chaos.",
    icon: "Moon",
    service: "parent-counselling",
  },
  {
    title: "Hitting, biting & aggression",
    body: "Behaviour at home or school that worries you, and isn't changing with scolding.",
    icon: "Hand",
    service: "behavioural-support",
  },
  {
    title: "Milestones & development",
    body: "Wondering whether speech, motor skills or learning are on track for their age.",
    icon: "Sprout",
    service: "nutrition-guidance",
  },
];

export type Service = {
  id: string;
  title: string;
  short: string;
  description: string;
  icon: string;
  durationMin: number;
  priceInr: number; // 0 = free, skips payment
  bookable: boolean;
  /** Not listed anywhere on the site; bookable only through a direct /book?service=<id> link. */
  hidden?: boolean;
  points: string[];
};

// TODO(client): confirm prices and durations. Prices below are placeholders.
export const services: Service[] = [
  {
    id: "discovery-call",
    title: "Free Discovery Call",
    short: "A short call to understand your concern and suggest the right next step.",
    description:
      "Not sure where to start? Tell Priti what's going on and she'll recommend the session that fits your family.",
    icon: "PhoneCall",
    durationMin: 15,
    priceInr: 0,
    bookable: true,
    points: ["15 minutes on video or phone", "No preparation needed", "No obligation"],
  },
  {
    id: "parent-counselling",
    title: "One-on-One Parent Counselling",
    short: "Private sessions for parents to work through everyday challenges with a clear plan.",
    description:
      "A confidential session to talk through what's happening at home and leave with practical, age-appropriate strategies.",
    icon: "MessagesSquare",
    durationMin: 50,
    priceInr: 2000,
    bookable: true,
    points: ["Routines, screen time, sleep", "Positive discipline", "A written action plan"],
  },
  {
    id: "behavioural-support",
    title: "Child Behaviour & Social Skills Support",
    short: "Gentle, play-based support for tantrums, aggression, shyness and social skills.",
    description:
      "Play-based sessions that help children name their feelings, manage big emotions and build friendships, with guidance for parents.",
    icon: "HeartHandshake",
    durationMin: 45,
    priceInr: 2000,
    bookable: true,
    points: ["Emotional regulation", "Social confidence", "Parent follow-up notes"],
  },
  {
    id: "nutrition-guidance",
    title: "Early Development & Nutrition Guidance",
    short: "Milestones, picky eating and healthy habits for the early years.",
    description:
      "Review your child's development and eating habits, and get simple routines and food ideas that work for your family.",
    icon: "Apple",
    durationMin: 45,
    priceInr: 2000,
    bookable: true,
    points: ["Milestone check-in", "Picky-eating strategies", "Meal & routine ideas"],
  },
  {
    id: "school-readiness",
    title: "Early-Age School Readiness",
    short: "Prepare your child, and yourself, for preschool or big school.",
    description:
      "An assessment of social, emotional and early-learning readiness, with activities to practise at home before school starts.",
    icon: "BookOpen",
    durationMin: 45,
    priceInr: 2000,
    bookable: true,
    points: ["Readiness assessment", "Separation-anxiety tips", "Home activity plan"],
  },
  {
    id: "workshops",
    title: "School & Parent Workshops",
    short: "Interactive workshops for schools, preschools and parent groups.",
    description:
      "Sessions for schools and communities on positive parenting, early learning and child behaviour. Tailored to your audience.",
    icon: "Presentation",
    durationMin: 90,
    priceInr: 0,
    bookable: false,
    points: ["For schools & communities", "Custom topics", `Enquire on ${contact.channel}`],
  },
  {
    // TODO: remove once live payments are verified. Open /book?service=payment-test to use it.
    id: "payment-test",
    title: "Payment Test (internal)",
    short: "Internal ₹10 booking for testing live payments. Not shown on the site.",
    description: "Internal test session.",
    icon: "PhoneCall",
    durationMin: 15,
    priceInr: 10,
    bookable: true,
    hidden: true,
    points: [],
  },
];

export const listedServices = services.filter((s) => !s.hidden);

export const bookableServices = listedServices.filter((s) => s.bookable);
export const getService = (id: string) => services.find((s) => s.id === id);

export const steps = [
  { title: "Choose a session", body: "Pick the service that matches your concern, or start with a free discovery call." },
  { title: "Pick a time", body: "See Priti's real availability and choose a slot. We hold it for you for 10 minutes." },
  { title: "Pay securely", body: "Pay with UPI, card or netbanking through Razorpay. Your session is confirmed instantly." },
  { title: "Meet online", body: "You'll get a calendar invite with the video link and a reminder before the session." },
];

export const faqs = [
  {
    q: "What age group do you work with?",
    a: "Priti works with parents of children from birth to 10 years, and with the children themselves where it helps.",
  },
  {
    q: "Are sessions online or in person?",
    a: `Sessions are held online by video call so you can join from home. Message us on ${contact.channel} to ask about in-person sessions.`, // TODO(client): confirm
  },
  {
    q: "Is what I share kept confidential?",
    a: "Yes. Everything discussed in a session stays between you and Priti, unless there is a concern for a child's safety.",
  },
  {
    q: "Does my child need to attend the session?",
    a: "Not for parent counselling. For behaviour & social skills support and school readiness, Priti will let you know when to bring your child.",
  },
  {
    q: "Can I reschedule or cancel?",
    a: "Yes. Your confirmation email has a link to reschedule. Please see the cancellation & refund policy for timelines.",
  },
  {
    q: "How do I pay?",
    a: "Payments are processed securely by Razorpay. You can pay with UPI, debit or credit card, or netbanking.",
  },
];

export const formatInr = (n: number) =>
  n === 0 ? "Free" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
