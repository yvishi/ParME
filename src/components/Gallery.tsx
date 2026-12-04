import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import CircularCarousel from "@/components/reactbits/CircularCarousel";
import { featuredPhotos, galleryPhotos } from "@/lib/gallery";

/**
 * Home page gallery preview: the photos marked `featured` in src/lib/gallery.ts in a slowly
 * drifting 3D ring (React Bits CircularCarousel), with a link to the full /gallery page. Visitors
 * who prefer reduced motion get a plain static grid instead (pure CSS switch, so nothing flickers).
 */
export function Gallery() {
  if (featuredPhotos.length === 0) return null;

  // The carousel draws plain <img> tags, so hand it Next's resized versions rather than the originals.
  const carouselItems = featuredPhotos.map((photo) => ({
    src: getImageProps({ src: photo.image, alt: photo.alt, width: 640, quality: 75 }).props.src,
    alt: photo.alt,
    title: photo.title,
  }));

  return (
    <section id="gallery" className="overflow-hidden bg-blush-soft">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Gallery</span>
          <h2 className="section-title mt-4">Moments from our events and workshops</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            Celebrations, workshops and charity drives with children, parents and the community.
          </p>
        </div>

        {/* Animated carousel (hidden when the visitor prefers reduced motion). */}
        <div className="relative mt-10 h-[340px] text-plum motion-reduce:hidden sm:h-[420px] lg:h-[460px]">
          <CircularCarousel
            items={carouselItems}
            preset="cylinder"
            intro="rise"
            autoplay="drift"
            speed={8}
            cardWidth={300}
            aspectRatio={4 / 3}
            gap={28}
            cornerRadius={24}
            parallax={0.2}
            stretch={0.3}
            depthFade={0.6}
            fadeColor="#fff6f9"
            innerShade={0.9}
            captions
            className="rounded-3xl"
          />
        </div>

        {/* Static fallback for prefers-reduced-motion. */}
        <ul className="mt-12 hidden grid-cols-2 gap-4 motion-reduce:grid sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
          {featuredPhotos.map((photo) => (
            <li key={photo.image.src}>
              <figure className="card overflow-hidden p-0">
                <Image
                  src={photo.image}
                  alt={photo.alt}
                  placeholder="blur"
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                  className="aspect-[4/3] w-full object-cover"
                />
                <figcaption className="px-4 py-3 text-center text-sm font-semibold text-plum">{photo.title}</figcaption>
              </figure>
            </li>
          ))}
        </ul>

        <div className="mt-8 text-center">
          <Link href="/gallery" className="btn-secondary">
            See all {galleryPhotos.length} photos <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
