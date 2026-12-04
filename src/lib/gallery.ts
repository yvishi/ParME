import type { StaticImageData } from "next/image";

import graduationCeremony from "@/assets/gallery/at-kids-graduation-ceremony.webp";
import culturalEvent from "@/assets/gallery/cultural-event-with-ladies.webp";
import christmas from "@/assets/gallery/at-christmas-with-kids.webp";
import farming from "@/assets/gallery/farming-with-kids.webp";
import grandparentsDay from "@/assets/gallery/grandparents-day.webp";
import awards from "@/assets/gallery/presenting-awards-in-a-ceremony.webp";
import momsKidsWorkshop from "@/assets/gallery/moms-and-kids-workshop.webp";
import sevaBharti from "@/assets/gallery/seva-bharti-charity.webp";
import mothersDay from "@/assets/gallery/mothers-day.webp";
import hostingGraduation from "@/assets/gallery/hosting-graduation-ceremony.webp";
import kidsNation from "@/assets/gallery/kids-nation.webp";
import eventForWomen from "@/assets/gallery/event-for-women.webp";
import parentsEvent from "@/assets/gallery/at-parents-event.webp";
import girlsOrphanage from "@/assets/gallery/charity-for-girl-orphanage.webp";
import myStaff from "@/assets/gallery/my-staff.webp";
import careerBuilding from "@/assets/gallery/career-building-event.webp";
import momsKidsEvent from "@/assets/gallery/moms-and-kids-event.webp";
import girlsEvent from "@/assets/gallery/girls-event.webp";
import withDrArti from "@/assets/gallery/with-dr-arti.webp";
import mothersDay2 from "@/assets/gallery/mothers-day-2.webp";
import awards2 from "@/assets/gallery/presenting-awards-in-a-ceremony-2.webp";
import pushpaOrphanage from "@/assets/gallery/charity-at-pushpa-orphanage.webp";
import smartKidsEvent from "@/assets/gallery/at-a-smart-kids-event.webp";
import withMsIndu from "@/assets/gallery/with-ms-indu.webp";
import withStaff from "@/assets/gallery/with-staff.webp";

/**
 * Photos for the /gallery page and the home page preview.
 *
 * Adding photos:
 *   1. Export the WhatsApp chat (with media), unzip it into ./gallery-import and run
 *      `npm run gallery:import`. It converts the photos into src/assets/gallery/ and prints draft
 *      import lines and entries to paste below.
 *   2. For each entry: tidy the title, describe the photo in `alt` (for screen readers), and pick
 *      one or more tags from `galleryTags`. Set `featured: true` to show it on the home page.
 *
 * Order matters: photos appear in this order, filling the columns from the top-left.
 */

/** The filter buttons on /gallery, in this order. Only tags that some photo uses are shown. */
export const galleryTags = ["Kids", "Women & Moms", "Families", "Charity", "Awards & Guests", "Our Team"] as const;
export type GalleryTag = (typeof galleryTags)[number];

export type GalleryPhoto = {
  image: StaticImageData;
  /** Short heading, shown on hover and in the full-screen view. */
  title: string;
  /** What the photo shows, for people using screen readers. */
  alt: string;
  tags: GalleryTag[];
  /** Shown in the home page preview (landscape photos look best there). */
  featured?: boolean;
};

export const galleryPhotos: GalleryPhoto[] = [
  { image: graduationCeremony, title: "Kids' graduation ceremony", alt: "Children in pink graduation gowns on stage with their teachers", tags: ["Kids"], featured: true },
  { image: culturalEvent, title: "Cultural event with the ladies", alt: "A large group of women in colourful outfits under a canopy of rainbow streamers", tags: ["Women & Moms"], featured: true },
  { image: christmas, title: "Christmas with the kids", alt: "Priti surrounded by children wearing Santa hats in a decorated classroom", tags: ["Kids"], featured: true },
  { image: farming, title: "Farming with kids", alt: "Priti helping young children plant a sapling in the soil", tags: ["Kids"] },
  { image: grandparentsDay, title: "Celebrating our grandparents", alt: "Grandparents and families gathered for a group photo in a hall", tags: ["Families"], featured: true },
  { image: awards, title: "Presenting awards at a ceremony", alt: "Priti presenting an award plaque on stage", tags: ["Awards & Guests"] },
  { image: momsKidsWorkshop, title: "Moms and kids workshop and sports day", alt: "Mothers and children gathered together outdoors under a white tent", tags: ["Women & Moms", "Kids"], featured: true },
  { image: sevaBharti, title: "Charity event at Seva Bharti", alt: "Girls seated in rows in front of a Seva Bharti banner", tags: ["Charity"], featured: true },
  { image: mothersDay, title: "Celebrating Mother's Day", alt: "Mothers and their children posing together on a stage decorated with stars", tags: ["Women & Moms", "Kids"] },
  { image: hostingGraduation, title: "Hosting the graduation ceremony", alt: "Priti speaking into a microphone on stage at the Smart Kids Academy graduation ceremony", tags: ["Kids"] },
  { image: kidsNation, title: "Kids Nation", alt: "A large group of young children seated outside a building with their teachers", tags: ["Kids"] },
  { image: eventForWomen, title: "Event for women", alt: "Priti with a mother and her young daughter on a red carpet", tags: ["Women & Moms"] },
  { image: parentsEvent, title: "Parents' event", alt: "Parents standing together in a crowded hall", tags: ["Families"] },
  { image: girlsOrphanage, title: "Charity at a girls' orphanage", alt: "Girls from an orphanage sitting together on a veranda", tags: ["Charity"], featured: true },
  { image: myStaff, title: "Our staff", alt: "Priti with her team of teachers in formal outfits on stage", tags: ["Our Team"] },
  { image: careerBuilding, title: "Career-building event with school kids", alt: "Priti taking a selfie in a classroom full of school students", tags: ["Kids"] },
  { image: momsKidsEvent, title: "Event with moms and kids", alt: "Mothers and children in festive clothes posing on a decorated stage", tags: ["Women & Moms", "Kids"], featured: true },
  { image: girlsEvent, title: "Girls' event", alt: "Girls in sparkling gowns singing and clapping on stage", tags: ["Kids"] },
  { image: withDrArti, title: "With Dr. Arti, oncologist, London", alt: "Priti standing with Dr. Arti and a friend in a garden at night", tags: ["Awards & Guests"] },
  { image: mothersDay2, title: "Celebrating Mother's Day", alt: "A big group of mothers and children in front of a castle backdrop", tags: ["Women & Moms", "Kids"], featured: true },
  { image: awards2, title: "Presenting awards at a ceremony", alt: "Award winners wearing sashes on stage with Priti and guests", tags: ["Awards & Guests", "Families"] },
  { image: pushpaOrphanage, title: "Charity at Pushpa Orphanage", alt: "Children at Pushpa Orphanage sitting on the floor in a classroom", tags: ["Charity"] },
  { image: smartKidsEvent, title: "At a Smart Kids Academy event", alt: "Priti speaking into a microphone in front of the Smart Kids Academy banner", tags: ["Kids"] },
  { image: withMsIndu, title: "With Ms. Indu, realtor, model and actress, USA", alt: "Priti and Ms. Indu smiling together at dinner", tags: ["Awards & Guests"] },
  { image: withStaff, title: "With the staff", alt: "Priti and her team in Santa hats taking a selfie", tags: ["Our Team"] },
];

export const featuredPhotos = galleryPhotos.filter((photo) => photo.featured);
