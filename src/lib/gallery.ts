/**
 * Photos shown in the "Gallery" section of the home page.
 *
 * This is the only file to edit when real photos arrive:
 *   1. Drop the photos into `public/images/gallery/` (JPG, PNG or WebP; portrait 4:5 looks best,
 *      roughly 1000px wide is plenty).
 *   2. Replace the entries below. `src` is the path from `public/`, `alt` describes the photo for
 *      screen readers, and `caption` (optional) is the short title shown under the active photo.
 *   3. Delete the placeholder `gallery-0X.svg` files once nothing points at them.
 *
 * Any number of photos works; 6 to 12 looks best in the rotating carousel.
 */
export type GalleryItem = {
  src: string;
  alt: string;
  caption?: string;
};

export const galleryItems: GalleryItem[] = [
  { src: "/images/gallery/gallery-01.svg", alt: "Placeholder: photo coming soon", caption: "Little moments" },
  { src: "/images/gallery/gallery-02.svg", alt: "Placeholder: photo coming soon", caption: "Learning through play" },
  { src: "/images/gallery/gallery-03.svg", alt: "Placeholder: photo coming soon", caption: "Growing together" },
  { src: "/images/gallery/gallery-04.svg", alt: "Placeholder: photo coming soon", caption: "Smart Studio" },
  { src: "/images/gallery/gallery-05.svg", alt: "Placeholder: photo coming soon", caption: "Story time" },
  { src: "/images/gallery/gallery-06.svg", alt: "Placeholder: photo coming soon", caption: "Bright ideas" },
  { src: "/images/gallery/gallery-07.svg", alt: "Placeholder: photo coming soon", caption: "Calm days" },
  { src: "/images/gallery/gallery-08.svg", alt: "Placeholder: photo coming soon", caption: "Celebrations" },
];
