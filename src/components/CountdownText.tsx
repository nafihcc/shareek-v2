import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/prayer-times";

/**
 * Isolated 1-second countdown leaf component so parent pages never re-render every second.
 */
export function CountdownText({
  targetAtMs,
  prefix = "in ",
  className = "",
}: {
  targetAtMs: number;
  prefix?: string;
  className?: string;
}) {
  const [remaining, setRemaining] = useState(() => Math.max(targetAtMs - Date.now(), 0));

  useEffect(() => {
    const update = () => setRemaining(Math.max(targetAtMs - Date.now(), 0));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [targetAtMs]);

  return (
    <span className={className}>
      {prefix}
      {formatCountdown(remaining)}
    </span>
  );
}
