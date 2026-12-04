import { memo } from "react";

/**
 * Lightweight Neo-Glass ambient backdrop with subtle Islamic geometric star lattice
 * in cool cobalt, indigo, and sky tones (zero animated blur filters for 60fps scroll).
 */
export const IslamicPatternBackground = memo(function IslamicPatternBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Static soft ambient colour mesh */}
      <div
        className="absolute inset-0 opacity-85 dark:opacity-70"
        style={{
          background:
            "radial-gradient(ellipse 65% 50% at 15% 0%, rgba(37, 99, 235, 0.14), transparent 70%), radial-gradient(ellipse 55% 45% at 88% 12%, rgba(99, 102, 241, 0.13), transparent 70%), radial-gradient(ellipse 60% 45% at 50% 95%, rgba(14, 165, 233, 0.10), transparent 70%)",
        }}
      />

      {/* Crisp static 8-pointed geometric lattice */}
      <svg className="w-full h-full opacity-[0.04] dark:opacity-[0.06]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="islamic-khatim-grid"
            width="96"
            height="96"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M48 0 L62 34 L96 48 L62 62 L48 96 L34 62 L0 48 L34 34 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.9"
              className="text-brand"
            />
            <rect
              x="24"
              y="24"
              width="48"
              height="48"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              className="text-brand-soft"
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
