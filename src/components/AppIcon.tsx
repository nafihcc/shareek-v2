import { useEffect, useRef, useState } from "react";
import { getAppIcon, isNative } from "@/lib/native";

const iconCache = new Map<string, string>();

function hueFor(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) % 360;
  return h;
}

interface AppIconProps {
  pkg: string;
  label: string;
  size?: number;
  className?: string;
}

export function AppIcon({ pkg, label, size = 52, className = "" }: AppIconProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [src, setSrc] = useState<string>(() => iconCache.get(pkg) ?? "");

  useEffect(() => {
    if (src || !isNative()) return;
    const node = ref.current;
    if (!node) return;
    const load = () => {
      const icon = getAppIcon(pkg);
      if (icon) {
        iconCache.set(pkg, icon);
        setSrc(icon);
      }
    };
    if (typeof IntersectionObserver === "undefined") {
      load();
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [pkg, src]);

  const radius = Math.round(size * 0.26);
  if (src) {
    return (
      <span ref={ref} className={`inline-block shrink-0 ${className}`} style={{ width: size, height: size }}>
        <img
          src={src}
          alt=""
          width={size}
          height={size}
          draggable={false}
          style={{ borderRadius: radius }}
          className="size-full object-cover"
        />
      </span>
    );
  }

  const hue = hueFor(pkg);
  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-semibold text-white ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        fontSize: size * 0.42,
        background: `linear-gradient(135deg, hsl(${hue} 45% 42%), hsl(${(hue + 24) % 360} 45% 34%))`,
      }}
    >
      {label.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
