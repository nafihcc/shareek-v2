import { useEffect, useMemo, useState } from "react";
import { useLocationSettings } from "@/context/location";
import {
  computePrayerTimes,
  computeThreeDaySequence,
  getCalendarPartsInZone,
  resolveNextFromSequence,
  type GeoPoint,
  type NextPrayerInfo,
  type PrayerTimesResult,
} from "@/lib/prayer-times";

/**
 * Ticks once every `intervalMs` (defaults to 30s so pages don't re-render every second).
 * Also refreshes immediately when the page becomes visible again.
 */
export function useNow(intervalMs = 30_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), intervalMs);
    const onVis = () => {
      if (document.visibilityState === "visible") setNow(new Date());
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [intervalMs]);

  return now;
}

export function usePrayerTimes(date?: Date): {
  result: PrayerTimesResult | null;
  next: NextPrayerInfo | null;
  now: Date | null;
} {
  const { location, settings } = useLocationSettings();
  const now = useNow(30_000);

  const point: GeoPoint = useMemo(
    () => ({
      latitude: location.latitude,
      longitude: location.longitude,
      elevation: location.elevation,
      timezone: location.timezone,
      utcOffsetSeconds: location.utcOffsetSeconds,
    }),
    [
      location.latitude,
      location.longitude,
      location.elevation,
      location.timezone,
      location.utcOffsetSeconds,
    ],
  );

  const targetDate = date ?? now;
  const dateKey = useMemo(() => {
    if (!targetDate) return null;
    const p = getCalendarPartsInZone(targetDate, location.timezone);
    return `${p.year}-${p.month}-${p.day}`;
  }, [targetDate ? Math.floor(targetDate.getTime() / 60_000) : null, location.timezone]);

  const result = useMemo(() => {
    if (!targetDate || !dateKey) return null;
    return computePrayerTimes(targetDate, point, settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, point, settings]);

  const sequence = useMemo(() => {
    if (!now || !dateKey) return null;
    return computeThreeDaySequence(point, settings, now);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, point, settings]);

  const next = useMemo(() => {
    if (!now || !sequence) return null;
    return resolveNextFromSequence(sequence, now.getTime());
  }, [now, sequence]);

  return { result, next, now };
}

export function useHijriDate(now: Date | null, timeZone?: string): string {
  const dayKey = now ? now.toDateString() : "";
  return useMemo(() => {
    if (!now) return "";
    try {
      return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", {
        day: "numeric",
        month: "long",
        year: "numeric",
        ...(timeZone ? { timeZone } : {}),
      }).format(now);
    } catch {
      return "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey, timeZone]);
}
