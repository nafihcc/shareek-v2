import { memo } from "react";

/**
 * Lightweight, zero-lag Islamic geometric background.
 * Uses a static SVG pattern fill (no heavy CSS blur filters or infinite JS/DOM animations)
 * so scrolling stays locked at 60-120fps on Android WebView.
 */
export const IslamicPatternBackground = memo(function IslamicPatternBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Subtle top courtyard radial light */}
      <div
        className="absolute inset-x-0 top-0 h-[420px] opacity-60 dark:opacity-35"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% -10%, color-mix(in srgb, var(--brand) 16%, transparent), transparent 70%), radial-gradient(ellipse 50% 45% at 88% 8%, color-mix(in srgb, var(--gold) 14%, transparent), transparent 70%)",
        }}
      />

      {/* Crisp static 8-pointed Andalusian star lattice */}
      <svg className="w-full h-full opacity-[0.045] dark:opacity-[0.06]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="islamic-khatim-grid"
            width="96"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            {/* Outer octagon / lattice */}
            <path
              d="M48 0 L62 34 L96 48 L62 62 L48 96 L34 62 L0 48 L34 34 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
              className="text-brand"
            />
            {/* Interlocking rotated square */}
            <rect
              x="24"
              y="24"
              width="48"
              height="48"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              className="text-gold"
            />
            <rect
              x="24"
              y="24"
              width="48"
              height="48"
              transform="rotate(45 48 48)"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              className="text-gold"
            />
            {/* Center medallion */}
            <circle
              cx="48"
              cy="48"
              r="7"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.8"
              className="text-brand"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#islamic-khatim-grid)" />
      </svg>
    </div>
  );
});
