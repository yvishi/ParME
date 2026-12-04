import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GalleryWall } from "@/components/gallery/GalleryWall";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos from Priti Bansal's workshops, celebrations, charity events and sessions with children and parents.",
};

export default function GalleryPage() {
  return (
    <section className="bg-blush-soft">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Gallery</span>
          <h1 className="section-title mt-4 sm:text-5xl">Moments from our events and workshops</h1>
          <p className="mt-4 text-lg leading-relaxed text-muted">
            Celebrations, workshops and charity drives with children, parents and the community over the years.
          </p>
        </div>

        <div className="mt-10">
          <GalleryWall />
        </div>

        <div className="mt-16 text-center">
          <Link href="/book" className="btn-primary">
            Book a session with Priti <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
