"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { GalleryPhoto } from "@/lib/gallery";

/**
 * Full-screen photo viewer built on the native <dialog>, which brings focus trapping, Escape to
 * close and a backdrop for free. Arrow keys, the on-screen buttons and swiping move between photos.
 */
export function Lightbox({
  photos,
  index,
  onChange,
}: {
  photos: GalleryPhoto[];
  index: number | null;
  onChange: (index: number | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const photo = index === null ? null : photos[index];

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (photo && !el.open) el.showModal();
    if (!photo && el.open) el.close();
  }, [photo]);

  if (!photo || index === null) return <dialog ref={dialog} className="hidden" />;

  const count = photos.length;
  const go = (step: number) => onChange((index + step + count) % count);
  const neighbours = count > 1 ? [photos[(index + 1) % count], photos[(index - 1 + count) % count]] : [];

  return (
    <dialog
      ref={dialog}
      aria-label={photo.title}
      onClose={() => onChange(null)}
      onClick={(e) => {
        // A click on the dark area closes, unless it was the end of a swipe.
        if (e.target === e.currentTarget && !swiped.current) dialog.current?.close();
        swiped.current = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      onPointerDown={(e) => (swipeStart.current = e.clientX)}
      onPointerUp={(e) => {
        if (swipeStart.current === null) return;
        const dx = e.clientX - swipeStart.current;
        swipeStart.current = null;
        swiped.current = Math.abs(dx) > 50;
        if (swiped.current && count > 1) go(dx < 0 ? 1 : -1);
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-plum/90 backdrop:backdrop-blur-sm"
    >
      <div className="pointer-events-none flex h-full flex-col items-center justify-center gap-4 px-4 py-6 sm:px-20">
        <div className="pointer-events-auto relative h-[68dvh] w-full max-w-5xl sm:h-[74dvh]">
          <Image
            key={photo.image.src}
            src={photo.image}
            alt={photo.alt}
            fill
            placeholder="blur"
            sizes="(min-width: 1024px) 1024px, 100vw"
            className="object-contain"
          />
        </div>

        <div className="pointer-events-auto max-w-2xl text-center text-white">
          <h2 className="font-serif text-xl font-bold sm:text-2xl">{photo.title}</h2>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-semibold">
            {photo.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-white/15 px-3 py-1">
                {tag}
              </span>
            ))}
            <span className="px-2 text-white/60 tabular-nums">
              {index + 1} / {count}
            </span>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => dialog.current?.close()}
        className="absolute top-4 right-4 grid size-11 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/30"
        aria-label="Close"
      >
        <X className="size-6" aria-hidden />
      </button>
      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(-1)}
            className="absolute top-1/2 left-3 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/30 sm:grid"
            aria-label="Previous photo"
          >
            <ChevronLeft className="size-7" aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            className="absolute top-1/2 right-3 hidden size-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/30 sm:grid"
            aria-label="Next photo"
          >
            <ChevronRight className="size-7" aria-hidden />
          </button>
        </>
      )}

      {/* Warm the cache for the photos either side so moving between them feels instant. */}
      <div hidden>
        {neighbours.map((p) => (
          <Image key={p.image.src} src={p.image} alt="" loading="eager" sizes="(min-width: 1024px) 1024px, 100vw" />
        ))}
      </div>
    </dialog>
  );
}
