import { useId } from "react";

/**
 * Brand mark: a pink star whose top point is longer than the others,
 * outlined with a thick white border. A soft pink shadow keeps the
 * white border visible on white backgrounds.
 */
export function Logo({ className = "size-10" }: { className?: string }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      role="img"
      aria-hidden
      style={{ filter: "drop-shadow(0 2px 3px rgb(163 22 79 / 0.35))" }}
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ec6a9a" />
          <stop offset="1" stopColor="#d6336c" />
        </linearGradient>
      </defs>
      <polygon
        points="50.0,15.0 58.8,46.9 81.4,48.8 64.3,63.6 69.4,85.7 50.0,74.0 30.6,85.7 35.7,63.6 18.6,48.8 41.2,46.9"
        fill={`url(#${id})`}
        stroke="#ffffff"
        strokeWidth={11}
        strokeLinejoin="round"
        paintOrder="stroke"
      />
    </svg>
  );
}
