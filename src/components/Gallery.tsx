import Image from "next/image";
import CircularCarousel from "@/components/reactbits/CircularCarousel";
import { galleryItems } from "@/lib/gallery";

/**
 * Home page gallery: a slowly drifting 3D ring of photos (React Bits CircularCarousel) that
 * visitors can drag, swipe or step through with the arrow keys. Visitors who prefer reduced
 * motion get a plain static grid instead (pure CSS switch, so nothing flickers on load).
 * Photos come from src/lib/gallery.ts.
 */
export function Gallery() {
  if (galleryItems.length === 0) return null;

  const carouselItems = galleryItems.map((item) => ({ src: item.src, alt: item.alt, title: item.caption }));
  const hasCaptions = galleryItems.some((item) => item.caption);

  return (
    <section id="gallery" className="overflow-hidden bg-blush-soft">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 md:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Gallery</span>
          <h2 className="section-title mt-4">Moments from our sessions and workshops</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            A glimpse of the warm, playful spaces where children and parents learn and grow together.
          </p>
        </div>

        {/* Animated carousel (hidden when the visitor prefers reduced motion). */}
        <div className="relative mt-10 h-[380px] text-plum motion-reduce:hidden sm:h-[460px] lg:h-[500px]">
          <CircularCarousel
            items={carouselItems}
            preset="cylinder"
            intro="rise"
            autoplay="drift"
            speed={8}
            cardWidth={240}
            aspectRatio={4 / 5}
            gap={28}
            cornerRadius={24}
            parallax={0.2}
            stretch={0.3}
            depthFade={0.6}
            fadeColor="#fff6f9"
            innerShade={0.9}
            captions={hasCaptions}
            className="rounded-3xl"
          />
        </div>
        <p className="mt-2 text-center text-sm text-muted motion-reduce:hidden">
          Drag, swipe or use the arrow keys to browse.
        </p>

        {/* Static fallback for prefers-reduced-motion. */}
        <ul className="mt-12 hidden grid-cols-2 gap-4 motion-reduce:grid sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
          {galleryItems.map((item) => (
            <li key={item.src}>
              <figure className="card overflow-hidden p-0">
                <Image
                  src={item.src}
                  alt={item.alt}
                  width={400}
                  height={500}
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                  className="aspect-[4/5] w-full object-cover"
                />
                {item.caption && (
                  <figcaption className="px-4 py-3 text-center text-sm font-semibold text-plum">{item.caption}</figcaption>
                )}
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
