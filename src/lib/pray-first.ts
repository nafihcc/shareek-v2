import { useCallback, useEffect, useState } from "react";
import {
  computePrayerTimes,
  type GeoPoint,
  type MethodSettings,
  type PrayerKey,
} from "@/lib/prayer-times";
import { isNative, nativeSaveConfig, nativeSaveSchedule } from "@/lib/native";

export type FardPrayer = Exclude<PrayerKey, "sunrise">;
export const FARD_PRAYERS: FardPrayer[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

export interface PrayFirstConfig {
  enabled: boolean;
  unlock: "prayed" | "timer";
  blockMinutes: number;
  strict: boolean;
  prayers: Record<FardPrayer, { adhan: boolean; block: boolean }>;
  blockedPackages: string[];
}

export const BLOCK_MINUTE_OPTIONS = [5, 10, 15, 20, 30, 45, 60] as const;

export const DEFAULT_PRAY_FIRST: PrayFirstConfig = {
  enabled: false,
  unlock: "prayed",
  blockMinutes: 20,
  strict: false,
  prayers: {
    fajr: { adhan: true, block: true },
    dhuhr: { adhan: true, block: true },
    asr: { adhan: true, block: true },
    maghrib: { adhan: true, block: true },
    isha: { adhan: true, block: true },
  },
  blockedPackages: [],
};

export const SUGGESTED_APPS: Array<{ pkg: string; label: string }> = [
  { pkg: "com.instagram.android", label: "Instagram" },
  { pkg: "com.google.android.youtube", label: "YouTube" },
  { pkg: "com.facebook.katana", label: "Facebook" },
  { pkg: "com.zhiliaoapp.musically", label: "TikTok" },
  { pkg: "com.snapchat.android", label: "Snapchat" },
  { pkg: "com.twitter.android", label: "X (Twitter)" },
  { pkg: "com.reddit.frontpage", label: "Reddit" },
  { pkg: "com.netflix.mediaclient", label: "Netflix" },
  { pkg: "org.telegram.messenger", label: "Telegram" },
  { pkg: "com.whatsapp", label: "WhatsApp" },
  { pkg: "com.pinterest", label: "Pinterest" },
  { pkg: "com.discord", label: "Discord" },
];

const STORAGE_KEY = "shareek.prayFirst";
const CHANGE_EVENT = "shareek:prayfirst";
const SCHEDULE_DAYS = 10;

function normalise(raw: Partial<PrayFirstConfig> | null): PrayFirstConfig {
  const base = DEFAULT_PRAY_FIRST;
  if (!raw) return base;
  const prayers = { ...base.prayers };
  for (const key of FARD_PRAYERS) {
    const saved = raw.prayers?.[key];
    if (saved) {
      prayers[key] = {
        adhan: saved.adhan ?? base.prayers[key].adhan,
        block: saved.block ?? base.prayers[key].block,
      };
    }
  }
  const minutes = Number(raw.blockMinutes);
  return {
    enabled: Boolean(raw.enabled),
    unlock: raw.unlock === "timer" ? "timer" : "prayed",
    blockMinutes: Number.isFinite(minutes) && minutes >= 5 && minutes <= 120 ? minutes : base.blockMinutes,
    strict: Boolean(raw.strict),
    prayers,
    blockedPackages: Array.isArray(raw.blockedPackages)
      ? raw.blockedPackages.filter((p): p is string => typeof p === "string")
      : [],
  };
}

export function loadPrayFirst(): PrayFirstConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return normalise(raw ? (JSON.parse(raw) as Partial<PrayFirstConfig>) : null);
  } catch {
    return DEFAULT_PRAY_FIRST;
  }
}

export function savePrayFirst(config: PrayFirstConfig): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function usePrayFirst() {
  const [config, setConfig] = useState<PrayFirstConfig>(DEFAULT_PRAY_FIRST);

  useEffect(() => {
    setConfig(loadPrayFirst());
    const onChange = () => setConfig(loadPrayFirst());
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  const update = useCallback((change: (current: PrayFirstConfig) => PrayFirstConfig) => {
    savePrayFirst(change(loadPrayFirst()));
  }, []);

  return { config, update };
}

export interface ScheduleEntry {
  key: FardPrayer;
  at: number;
}

export function buildSchedule(
  point: GeoPoint,
  settings: MethodSettings,
  from: Date = new Date(),
  days: number = SCHEDULE_DAYS,
): ScheduleEntry[] {
  const entries: ScheduleEntry[] = [];
  const cutoff = from.getTime() - 60 * 60_000;
  for (let i = -1; i <= days; i += 1) {
    const noon = new Date(from.getTime() + i * 86_400_000);
    const times = computePrayerTimes(noon, point, settings).times;
    for (const key of FARD_PRAYERS) {
      const at = times[key].getTime();
      if (at >= cutoff) entries.push({ key, at });
    }
  }
  return entries.sort((a, b) => a.at - b.at);
}

export function syncToNative(
  config: PrayFirstConfig,
  point: GeoPoint,
  settings: MethodSettings,
): void {
  if (!isNative()) return;
  nativeSaveConfig(JSON.stringify(config));
  nativeSaveSchedule(JSON.stringify(buildSchedule(point, settings)));
}
