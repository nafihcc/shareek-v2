import type { SVGProps } from "react";

/**
 * Shareek (شَرِيك) Emblem — Midnight Navy & Sapphire medallion with subtle Warm Gold Na'l Shareef & Qubbah.
 */
export function ShareekLogo({ className = "w-9 h-9", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Shareek Logo"
      {...props}
    >
      <defs>
        <linearGradient id="shareek-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="100%" stopColor="#1e3a8a" />
        </linearGradient>
        <linearGradient id="qubbah-twilight" x1="20" y1="16" x2="44" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e40af" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="nal-foil" x1="16" y1="6" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="60%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#shareek-bg)" />
      <rect
        x="3.5"
        y="3.5"
        width="57"
        height="57"
        rx="14.5"
        stroke="url(#nal-foil)"
        strokeOpacity="0.3"
        strokeWidth="1"
      />

      <path
        d="M32 7C23.5 10.2 18.5 16.8 18.5 23.5C18.5 28.2 21.6 31.6 21.6 35.5C21.6 39.4 19 42.8 19 47.5C19 52.8 24.4 56.5 32 56.5C39.6 56.5 45 52.8 45 47.5C45 42.8 42.4 39.4 42.4 35.5C42.4 31.6 45.5 28.2 45.5 23.5C45.5 16.8 40.5 10.2 32 7Z"
        fill="#ffffff"
        fillOpacity="0.05"
        stroke="url(#nal-foil)"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />

      <line x1="32" y1="14.5" x2="32" y2="18.5" stroke="url(#nal-foil)" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="32" cy="14" r="1.1" fill="#fbbf24" />

      <path
        d="M23.5 31.5C23.5 24.5 26.8 19.5 32 17.5C37.2 19.5 40.5 24.5 40.5 31.5H23.5Z"
        fill="url(#qubbah-twilight)"
        stroke="url(#nal-foil)"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />

      <rect
        x="23"
        y="31.5"
        width="18"
        height="3.5"
        rx="1"
        fill="#0f172a"
        stroke="url(#nal-foil)"
        strokeWidth="1"
      />

      <path
        d="M24 36.5C26.8 39.5 29.5 41.2 32 43.8C34.5 41.2 37.2 39.5 40 36.5"
        stroke="url(#nal-foil)"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M32 45.8L33.2 48.2L35.8 48.6L33.9 50.4L34.4 53L32 51.7L29.6 53L30.1 50.4L28.2 48.6L30.8 48.2L32 45.8Z"
        fill="url(#nal-foil)"
        fillOpacity="0.88"
      />
    </svg>
  );
}
