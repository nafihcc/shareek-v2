import { memo } from "react";

/**
 * Calm, atmospheric 'deep twilight & warm sand' backdrop:
 * warm alabaster canvas with faint radial warmth and whisper-quiet geometric lattice.
 */
export const IslamicPatternBackground = memo(function IslamicPatternBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Subtle canvas gradient from #F8FAFC to #F1F5F9 */}
      <div
        className="absolute inset-0 dark:hidden"
        style={{
          background:
            "linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)",
        }}
      />

      {/* Faint soft radial ambient warmth & twilight wash behind major cards */}
      <div
        className="absolute inset-0 opacity-90 dark:opacity-65"
        style={{
          background:
            "radial-gradient(ellipse 55% 45% at 18% 22%, rgba(30, 58, 138, 0.055), transparent 72%), radial-gradient(ellipse 50% 45% at 80% 18%, rgba(217, 119, 6, 0.045), transparent 72%), radial-gradient(ellipse 60% 40% at 50% 90%, rgba(15, 23, 42, 0.03), transparent 70%)",
        }}
      />

      {/* Whisper-quiet 5% geometric lattice */}
      <svg className="w-full h-full opacity-[0.03] dark:opacity-[0.045]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern
            id="islamic-khatim-grid"
            width="104"
            height="104"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M52 0 L67 37 L104 52 L67 67 L52 104 L37 67 L0 52 L37 37 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.75"
              className="text-deep"
            />
            <rect
              x="26"
              y="26"
              width="52"
              height="52"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.6"
              className="text-brand"
            />
            <circle
              cx="52"
              cy="52"
              r="7"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              className="text-gold"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#islamic-khatim-grid)" />
      </svg>
    </div>
  );
});
