import { useId, type SVGProps } from "react";

/**
 * Shareek (شَرِيك) Brand Mark — Architectural pointed Mihrab arch framing a
 * subtle Rub el Hizb geometric lattice, crescent moon, and North Star compass glint.
 * Uses Midnight Navy (#0F172A), Deep Sapphire (#1E3A8A), Alabaster (#F8FAFC),
 * and refined Warm Gold (#F59E0B).
 */
export function ShareekLogo({ className = "w-9 h-9", ...props }: SVGProps<SVGSVGElement>) {
  const uid = useId().replace(/:/g, "");
  const bgId = `shk-bg-${uid}`;
  const archId = `shk-arch-${uid}`;
  const goldId = `shk-gold-${uid}`;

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
        <linearGradient id={bgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#090F1E" />
          <stop offset="55%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={archId} x1="18" y1="12" x2="46" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={goldId} x1="30" y1="20" x2="42" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Rounded squircle frame */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${bgId})`} />
      <rect
        x="3.25"
        y="3.25"
        width="57.5"
        height="57.5"
        rx="14.75"
        stroke="#FFFFFF"
        strokeOpacity="0.14"
        strokeWidth="1"
      />

      {/* Subtle sacred Rub el Hizb octagram wireframe */}
      <rect
        x="15"
        y="15"
        width="34"
        height="34"
        rx="3"
        stroke="#93C5FD"
        strokeOpacity="0.12"
        strokeWidth="1"
      />
      <rect
        x="15"
        y="15"
        width="34"
        height="34"
        rx="3"
        transform="rotate(45 32 32)"
        stroke="#93C5FD"
        strokeOpacity="0.12"
        strokeWidth="1"
      />

      {/* Architectural pointed Mihrab arch */}
      <path
        d="M32 13.5C23.6 19.6 18.5 27.6 18.5 38.2V47.5H45.5V38.2C45.5 27.6 40.4 19.6 32 13.5Z"
        fill="#090F1E"
        fillOpacity="0.46"
        stroke={`url(#${archId})`}
        strokeWidth="2.35"
        strokeLinejoin="round"
      />

      {/* Warm gold architectural foundation line */}
      <line
        x1="21.5"
        y1="51.2"
        x2="42.5"
        y2="51.2"
        stroke={`url(#${goldId})`}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />

      {/* Sculptural crescent moon */}
      <path
        d="M35.4 39.8C30.4 39.8 26.4 35.8 26.4 30.8C26.4 26.8 29 23.4 32.6 22.2C27.1 22.6 22.8 27.1 22.8 32.7C22.8 38.5 27.5 43.2 33.3 43.2C36.6 43.2 39.6 41.6 41.5 39.2C39.7 39.6 37.6 39.8 35.4 39.8Z"
        fill="#F8FAFC"
      />

      {/* 4-point compass / North Star spark */}
      <path
        d="M36.5 24L37.8 27.3L41.1 28.6L37.8 29.9L36.5 33.2L35.2 29.9L31.9 28.6L35.2 27.3L36.5 24Z"
        fill={`url(#${goldId})`}
      />
    </svg>
  );
}
