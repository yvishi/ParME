"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { galleryPhotos, galleryTags, type GalleryPhoto, type GalleryTag } from "@/lib/gallery";
import { Lightbox } from "./Lightbox";

/** Photos shown before the "Show more" button, and how many each click adds. */
const BATCH = 30;

/** Column counts per screen size; each layout is rendered and CSS shows the one that fits. */
const LAYOUTS = [
  { columns: 2, className: "grid gap-3 sm:hidden" },
  { columns: 3, className: "hidden gap-5 sm:grid lg:hidden" },
  { columns: 4, className: "hidden gap-5 lg:grid" },
];

type Placed = { photo: GalleryPhoto; index: number };

/**
 * Masonry: each photo goes into whichever column is currently shortest, so photos keep their own
 * shape, columns end at about the same height, and the order still reads left to right.
 */
function toColumns(photos: GalleryPhoto[], count: number): Placed[][] {
  const columns: Placed[][] = Array.from({ length: count }, () => []);
  const heights = new Array<number>(count).fill(0);
  photos.forEach((photo, index) => {
    const shortest = heights.indexOf(Math.min(...heights));
    columns[shortest].push({ photo, index });
    heights[shortest] += photo.image.height / photo.image.width + 0.04; // + the gap
  });
  return columns;
}

export function GalleryWall() {
  const [tag, setTag] = useState<GalleryTag | null>(null);
  const [shown, setShown] = useState(BATCH);
  const [open, setOpen] = useState<number | null>(null);

  const tags = galleryTags
    .map((t) => ({ tag: t, count: galleryPhotos.filter((p) => p.tags.includes(t)).length }))
    .filter((t) => t.count > 0);
  const filtered = useMemo(() => (tag ? galleryPhotos.filter((p) => p.tags.includes(tag)) : galleryPhotos), [tag]);
  const visible = filtered.slice(0, shown);

  const choose = (next: GalleryTag | null) => {
    setTag(next);
    setShown(BATCH);
  };

  return (
    <>
      <div role="group" aria-label="Filter photos" className="flex flex-wrap justify-center gap-2">
        <FilterButton active={tag === null} onClick={() => choose(null)} label="All" count={galleryPhotos.length} />
        {tags.map((t) => (
          <FilterButton
            key={t.tag}
            active={tag === t.tag}
            onClick={() => choose(t.tag)}
            label={t.tag}
            count={t.count}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {visible.length} of {filtered.length} photos{tag ? ` tagged ${tag}` : ""}.
      </p>

      <div className="mt-10">
        {LAYOUTS.map((layout) => {
          // A filter with only a few photos gets fewer, centred columns instead of empty ones.
          const columns = Math.max(1, Math.min(layout.columns, visible.length));
          return (
            <div
              key={layout.columns}
              className={`mx-auto ${layout.className}`}
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
                maxWidth: columns < layout.columns ? `${(columns / layout.columns) * 100}%` : undefined,
              }}
            >
              {toColumns(visible, columns).map((column, i) => (
                <ul key={i} className="flex flex-col gap-3 sm:gap-5">
                  {column.map(({ photo, index }) => (
                    <li key={photo.image.src}>
                      <Tile photo={photo} preload={index < 4} onOpen={() => setOpen(index)} />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          );
        })}
      </div>

      {shown < filtered.length && (
        <div className="mt-12 text-center">
          <button type="button" className="btn-secondary" onClick={() => setShown((s) => s + BATCH)}>
            Show more photos ({filtered.length - shown})
          </button>
        </div>
      )}

      <Lightbox photos={filtered} index={open} onChange={setOpen} />
    </>
  );
}

function FilterButton({
  active,
  onClick,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count: number;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
        active
          ? "border-brand bg-brand text-white shadow-soft"
          : "border-line bg-white text-ink hover:border-rose-light hover:bg-blush-soft"
      }`}
    >
      {label} <span className={active ? "text-white/75" : "text-muted"}>{count}</span>
    </button>
  );
}

function Tile({ photo, preload, onOpen }: { photo: GalleryPhoto; preload: boolean; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${photo.title}: open larger`}
      className="group relative block w-full overflow-hidden rounded-2xl bg-blush shadow-card"
    >
      <Image
        src={photo.image}
        alt={photo.alt}
        placeholder="blur"
        loading={preload ? "eager" : "lazy"}
        sizes="(min-width: 1152px) 270px, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
        className="h-auto w-full transition duration-500 group-hover:scale-[1.03]"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-plum/85 via-plum/40 to-transparent px-4 pt-10 pb-3 text-left text-sm font-semibold text-white opacity-0 transition duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        {photo.title}
      </span>
    </button>
  );
}
