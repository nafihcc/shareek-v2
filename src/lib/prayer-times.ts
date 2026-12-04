/**
 * Prayer time engine following the traditional (Shafi'i / Sunni Kerala) reckoning:
 *
 *  - Maghrib  : visible sunset (upper limb on the visible horizon, 0.833° refraction)
 *               plus a fixed 4-minute safety margin for complete disc disappearance.
 *  - Fajr     : true dawn (al-fajr al-sadiq) = sun 20° below the astronomical horizon.
 *  - Isha     : disappearance of red twilight = sun 18° below the astronomical horizon.
 *  - Asr      : Shafi'i (shadow factor 1) or Hanafi (shadow factor 2).
 *  - Dhuhr    : solar transit (zawal).
 *
 * All computations use pure UTC epoch math calibrated to the target location's timezone
 * so prayer times remain accurate even when viewing cities in other timezones.
 */

export type PrayerKey = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

export interface GeoPoint {
  latitude: number;
  longitude: number;
  /** metres above sea level */
  elevation: number;
  /** optional IANA timezone name, e.g. "Asia/Kolkata" */
  timezone?: string;
  /** optional fallback UTC offset in seconds */
  utcOffsetSeconds?: number;
}

export interface MethodSettings {
  fajrAngle: number;
  ishaAngle: number;
  asrShadowFactor: number;
  maghribLagMinutes: number;
  adjustments: Record<PrayerKey, number>;
}

export const DEFAULT_SETTINGS: MethodSettings = {
  fajrAngle: 20,
  ishaAngle: 18,
  asrShadowFactor: 1,
  maghribLagMinutes: 4,
  adjustments: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
};

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

const sin = (d: number) => Math.sin(d * D2R);
const cos = (d: number) => Math.cos(d * D2R);
const tan = (d: number) => Math.tan(d * D2R);
const arcsin = (x: number) => Math.asin(x) * R2D;
const arccos = (x: number) => Math.acos(x) * R2D;
const arctan2 = (y: number, x: number) => Math.atan2(y, x) * R2D;
const arccot = (x: number) => Math.atan(1 / x) * R2D;

const fixAngle = (a: number) => ((a % 360) + 360) % 360;
const fixHour = (a: number) => ((a % 24) + 24) % 24;

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const a = Math.floor(y / 100);
  const b = 2 - a + Math.floor(a / 4);
  return (
    Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + b - 1524.5
  );
}

function sunPosition(jd: number): { declination: number; equationOfTime: number } {
  const d = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * d);
  const q = fixAngle(280.459 + 0.98564736 * d);
  const l = fixAngle(q + 1.915 * sin(g) + 0.02 * sin(2 * g));
  const e = 23.439 - 0.00000036 * d;

  const ra = fixHour(arctan2(cos(e) * sin(l), cos(l)) / 15);
  const declination = arcsin(sin(e) * sin(l));
  const equationOfTime = q / 15 - ra;
  return { declination, equationOfTime };
}

/** Dip of the visible horizon in degrees for an observer `metres` above sea level. */
export function horizonDip(metres: number): number {
  if (!metres || metres <= 0) return 0;
  return 0.0347 * Math.sqrt(metres);
}

interface Solar {
  jd: number;
  latitude: number;
}

function midDay(ctx: Solar, t: number): number {
  const { equationOfTime } = sunPosition(ctx.jd + t);
  return fixHour(12 - equationOfTime);
}

function sunAngleTime(ctx: Solar, angle: number, t: number, direction: "ccw" | "cw"): number {
  const { declination } = sunPosition(ctx.jd + t);
  const noon = midDay(ctx, t);
  const numerator = -sin(angle) - sin(declination) * sin(ctx.latitude);
  const denominator = cos(declination) * cos(ctx.latitude);
  const ratio = numerator / denominator;
  if (ratio > 1 || ratio < -1) return NaN;
  const hourAngle = arccos(ratio) / 15;
  return noon + (direction === "ccw" ? -hourAngle : hourAngle);
}

function asrAngle(ctx: Solar, factor: number, t: number): number {
  const { declination } = sunPosition(ctx.jd + t);
  return -arccot(factor + tan(Math.abs(ctx.latitude - declination)));
}

/** Resolve UTC offset in minutes EAST of UTC for a given IANA timezone at `date`. */
export function getTimezoneOffsetMinutes(
  date: Date,
  timeZone?: string,
  fallbackOffsetSeconds?: number,
  longitude?: number,
): number {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone,
        timeZoneName: "shortOffset",
      }).formatToParts(date);
      const tzName = parts.find((p) => p.type === "timeZoneName")?.value ?? "";
      const match = tzName.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/i);
      if (match) {
        const sign = match[1] === "-" ? -1 : 1;
        const hrs = parseInt(match[2] ?? "0", 10);
        const mins = parseInt(match[3] ?? "0", 10);
        return sign * (hrs * 60 + mins);
      }
      if (/^GMT$/i.test(tzName) || /^UTC$/i.test(tzName)) return 0;
    } catch {
      /* invalid or unsupported IANA zone; fall through */
    }
  }
  if (typeof fallbackOffsetSeconds === "number" && Number.isFinite(fallbackOffsetSeconds)) {
    return Math.round(fallbackOffsetSeconds / 60);
  }
  if (typeof longitude === "number" && Number.isFinite(longitude)) {
    // Only if browser timezone isn't matching and no zone metadata was resolved,
    // keep browser offset when close, else estimate 15° solar zone.
    const browserOffset = -date.getTimezoneOffset();
    const solarHours = Math.round(longitude / 15);
    if (Math.abs(browserOffset / 60 - solarHours) <= 2.5) return browserOffset;
    return solarHours * 60;
  }
  return -date.getTimezoneOffset();
}

export function getCalendarPartsInZone(
  date: Date,
  timeZone?: string,
): { year: number; month: number; day: number } {
  if (timeZone) {
    try {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).formatToParts(date);
      const year = Number(parts.find((p) => p.type === "year")?.value);
      const month = Number(parts.find((p) => p.type === "month")?.value);
      const day = Number(parts.find((p) => p.type === "day")?.value);
      if (year && month && day) return { year, month, day };
    } catch {
      /* fall through */
    }
  }
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

export interface PrayerTimesResult {
  times: Record<PrayerKey, Date>;
  declination: number;
  equationOfTime: number;
  horizonDipDegrees: number;
  maghribLagMinutes: number;
  timezoneOffsetMinutes: number;
}

export function computePrayerTimes(
  date: Date,
  point: GeoPoint,
  settings: MethodSettings = DEFAULT_SETTINGS,
  explicitTzOffsetMin?: number,
): PrayerTimesResult {
  const { latitude, longitude, elevation, timezone, utcOffsetSeconds } = point;
  const tzOffsetMin =
    explicitTzOffsetMin ??
    getTimezoneOffsetMinutes(date, timezone, utcOffsetSeconds, longitude);

  const { year, month, day } = getCalendarPartsInZone(date, timezone);
  const jd = julianDate(year, month, day) - longitude / (15 * 24);
  const ctx: Solar = { jd, latitude };

  const dip = horizonDip(elevation);
  const horizonAngle = 0.833;

  let fajr = 5 / 24;
  let sunrise = 6 / 24;
  let dhuhr = 12 / 24;
  let asr = 13 / 24;
  let maghrib = 18 / 24;
  let isha = 19 / 24;

  for (let i = 0; i < 3; i += 1) {
    fajr = sunAngleTime(ctx, settings.fajrAngle, fajr, "ccw") / 24;
    sunrise = sunAngleTime(ctx, horizonAngle, sunrise, "ccw") / 24;
    dhuhr = midDay(ctx, dhuhr) / 24;
    asr = sunAngleTime(ctx, asrAngle(ctx, settings.asrShadowFactor, asr), asr, "cw") / 24;
    maghrib = sunAngleTime(ctx, horizonAngle, maghrib, "cw") / 24;
    isha = sunAngleTime(ctx, settings.ishaAngle, isha, "cw") / 24;
  }

  const sunsetHours = sunAngleTime(ctx, horizonAngle, 18 / 24, "cw");
  maghrib = (sunsetHours + settings.maghribLagMinutes / 60) / 24;

  const tzHours = tzOffsetMin / 60;
  const toLocalHours = (h: number) => h * 24 + tzHours - longitude / 15;

  const raw: Record<PrayerKey, number> = {
    fajr: toLocalHours(fajr),
    sunrise: toLocalHours(sunrise),
    dhuhr: toLocalHours(dhuhr),
    asr: toLocalHours(asr),
    maghrib: toLocalHours(maghrib),
    isha: toLocalHours(isha),
  };

  // Midnight UTC for (year, month, day) in the target timezone
  const localMidnightUtcMs = Date.UTC(year, month - 1, day) - tzOffsetMin * 60_000;

  const times = {} as Record<PrayerKey, Date>;
  (Object.keys(raw) as PrayerKey[]).forEach((key) => {
    const isEvent = key === "sunrise";
    const adjustment = isEvent ? 0 : (settings.adjustments[key] ?? 0);
    const minutes = raw[key] * 60 + adjustment;
    times[key] = new Date(localMidnightUtcMs + Math.round(minutes) * 60_000);
  });

  const { declination, equationOfTime } = sunPosition(jd + dhuhr);

  return {
    times,
    declination,
    equationOfTime,
    horizonDipDegrees: dip,
    maghribLagMinutes: settings.maghribLagMinutes,
    timezoneOffsetMinutes: tzOffsetMin,
  };
}

export const PRAYER_ORDER: PrayerKey[] = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: "Fajr",
  sunrise: "Sunrise",
  dhuhr: "Dhuhr",
  asr: "Asr",
  maghrib: "Maghrib",
  isha: "Isha",
};

export function prayerBasis(key: PrayerKey, s: MethodSettings): string {
  switch (key) {
    case "fajr":
      return `True dawn · ${s.fajrAngle}° below astronomical horizon`;
    case "sunrise":
      return "Upper limb clears visible horizon";
    case "dhuhr":
      return "Solar transit (zawāl)";
    case "asr":
      return s.asrShadowFactor === 1
        ? "Shāfiʿī · shadow = object + noon shadow"
        : "Ḥanafī · shadow = 2× object + noon shadow";
    case "maghrib":
      return `${s.maghribLagMinutes} min after visible sunset`;
    case "isha":
      return `Red twilight gone · ${s.ishaAngle}° below horizon`;
  }
}

export function formatTime(date: Date, hour12 = false, timeZone?: string): string {
  try {
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12,
      ...(timeZone ? { timeZone } : {}),
    });
  } catch {
    return date.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12,
    });
  }
}

export interface NextPrayerInfo {
  key: PrayerKey;
  at: Date;
  previousKey: PrayerKey;
  previousAt: Date;
  msRemaining: number;
  progress: number;
}

export function computeThreeDaySequence(
  point: GeoPoint,
  settings: MethodSettings,
  referenceDate: Date,
): Array<{ key: PrayerKey; at: Date }> {
  const today = computePrayerTimes(referenceDate, point, settings).times;
  const tomorrow = computePrayerTimes(
    new Date(referenceDate.getTime() + 86_400_000),
    point,
    settings,
  ).times;
  const yesterday = computePrayerTimes(
    new Date(referenceDate.getTime() - 86_400_000),
    point,
    settings,
  ).times;

  const sequence: Array<{ key: PrayerKey; at: Date }> = [];
  [yesterday, today, tomorrow].forEach((set) => {
    PRAYER_ORDER.forEach((key) => sequence.push({ key, at: set[key] }));
  });
  sequence.sort((a, b) => a.at.getTime() - b.at.getTime());
  return sequence;
}

export function resolveNextFromSequence(
  sequence: Array<{ key: PrayerKey; at: Date }>,
  nowMs: number,
): NextPrayerInfo {
  const foundIdx = sequence.findIndex((item) => item.at.getTime() > nowMs);
  const idx = foundIdx === -1 ? sequence.length - 1 : foundIdx;
  const next = sequence[idx]!;
  const prev = sequence[Math.max(idx - 1, 0)]!;
  const span = next.at.getTime() - prev.at.getTime();
  const done = nowMs - prev.at.getTime();

  return {
    key: next.key,
    at: next.at,
    previousKey: prev.key,
    previousAt: prev.at,
    msRemaining: next.at.getTime() - nowMs,
    progress: span > 0 ? Math.min(Math.max(done / span, 0), 1) : 0,
  };
}

export function findNextPrayer(
  point: GeoPoint,
  settings: MethodSettings,
  now = new Date(),
): NextPrayerInfo {
  const sequence = computeThreeDaySequence(point, settings, now);
  return resolveNextFromSequence(sequence, now.getTime());
}

export function formatCountdown(ms: number): string {
  const total = Math.max(Math.floor(ms / 1000), 0);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}
