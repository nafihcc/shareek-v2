import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  Clock,
  Compass,
  FileText,
  HandHeart,
  MapPin,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
} from "lucide-react";
import { useLocationSettings } from "@/context/location";
import { useHijriDate, usePrayerTimes } from "@/hooks/usePrayerTimes";
import { CountdownText } from "@/components/CountdownText";
import { LocationDialog } from "@/components/LocationDialog";
import {
  PRAYER_LABELS,
  PRAYER_ORDER,
  formatTime,
  prayerBasis,
  type PrayerKey,
} from "@/lib/prayer-times";
import { compassPointName, qiblaBearing } from "@/lib/qibla";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Shareek — Prayer Times, Quran, Qibla & Daily Worship" },
      {
        name: "description",
        content:
          "Prayer times computed live from your coordinates, elevation, and timezone: Fajr at 20°, Isha at 18°, Maghrib 4 minutes after sunset, plus Noble Quran, Qibla, and Hisn al-Muslim.",
      },
    ],
  }),
  component: Home,
});

// Deliberately muted, low-saturation semantic row icon tints
const PRAYER_META: Record<PrayerKey, { icon: typeof Sun; arabic: string; tint: string }> = {
  fajr: {
    icon: Moon,
    arabic: "الفجر",
    tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
  sunrise: {
    icon: Sunrise,
    arabic: "الشروق",
    tint: "bg-[#FBF2E9] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300",
  },
  dhuhr: {
    icon: Sun,
    arabic: "الظهر",
    tint: "bg-[#FBF2E9] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300",
  },
  asr: {
    icon: Clock,
    arabic: "العصر",
    tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
  maghrib: {
    icon: Sunset,
    arabic: "المغرب",
    tint: "bg-[#FBF2E9] text-[#9A3412] dark:bg-amber-950/50 dark:text-amber-300",
  },
  isha: {
    icon: Moon,
    arabic: "العشاء",
    tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
};

const HOUR12_KEY = "shareek.hour12";

function Home() {
  const { location, settings, isDefault, detecting } = useLocationSettings();
  const { result, next, now } = usePrayerTimes();
  const hijri = useHijriDate(now, location.timezone);
  const [dialog, setDialog] = useState(false);
  const [hour12, setHour12] = useState(false);

  useEffect(() => {
    try {
      setHour12(localStorage.getItem(HOUR12_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);

  const toggleHour12 = () => {
    const val = !hour12;
    setHour12(val);
    try {
      localStorage.setItem(HOUR12_KEY, val ? "1" : "0");
    } catch {
      /* ignore */
    }
  };

  const bearing = qiblaBearing(location.latitude, location.longitude);

  return (
    <main className="max-w-6xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-9 pb-6 sm:pb-12">
      {/* Top Location & Hijri Date Header aligned strictly to grid */}
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-block size-1.5 rounded-full bg-brand shrink-0" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand truncate">
              {hijri || "Today"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialog(true)}
            className="mt-1 inline-flex items-center gap-1 text-left group cursor-pointer max-w-full"
          >
            <h1 className="text-2xl sm:text-[2.25rem] font-semibold text-deep font-display tracking-tight leading-tight group-hover:text-brand transition-colors truncate">
              {location.name}
              {location.region ? `, ${location.region.split(",")[0]}` : ""}
            </h1>
            <ChevronRight className="size-5 text-muted-foreground group-hover:text-brand transition-colors mt-0.5 shrink-0" />
          </button>
          {isDefault && !detecting && (
            <button
              type="button"
              onClick={() => setDialog(true)}
              className="mt-1.5 block text-xs text-brand font-medium hover:underline cursor-pointer"
            >
              Default city shown — tap to detect your location →
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleHour12}
            className="menu-btn neu-pill px-3.5 py-1.5 rounded-full text-xs font-medium text-deep cursor-pointer"
          >
            {hour12 ? "12-hour" : "24-hour"}
          </button>
          <span className="neu-inset px-3.5 py-1.5 rounded-full text-xs font-mono text-muted-foreground">
            {Math.round(location.elevation)} m
          </span>
        </div>
      </div>

      {/* Pixel-Aligned 12-Col Grid: Left stack height equals Right card height */}
      <section className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Stack */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          {/* Deep Twilight Night-Sky Hero Card */}
          <div
            className="relative overflow-hidden rounded-3xl p-6 sm:p-7 text-white border border-white/15"
            style={{
              background: "linear-gradient(145deg, #0f172a 0%, #172554 55%, #1e3a8a 100%)",
              boxShadow: "0 20px 35px -12px rgba(15, 23, 42, 0.35)",
            }}
          >
            {/* Whisper-quiet 7% gold foil geometric lines & hand-placed calligraphy */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              className="pointer-events-none absolute -right-8 -top-8 size-48 opacity-[0.14] text-amber-400"
            >
              <circle cx="110" cy="110" r="92" fill="none" stroke="currentColor" strokeWidth="1" />
              <rect
                x="48"
                y="48"
                width="124"
                height="124"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
              />
              <rect
                x="48"
                y="48"
                width="124"
                height="124"
                transform="rotate(45 110 110)"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
              />
              <path
                d="M110 30 C82 58 72 86 72 118 L148 118 C148 86 138 58 110 30 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/25 text-[10px] uppercase tracking-[0.16em] font-semibold text-amber-300">
                Next Prayer
              </span>
              <span className="font-arabic text-base text-amber-300/90" dir="rtl">
                أَقِمِ الصَّلَاةَ
              </span>
            </div>

            <div className="relative z-10 mt-5 sm:mt-6 flex items-end justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <div className="flex items-baseline gap-2">
                  <p className="text-3xl sm:text-[2.75rem] font-semibold font-display tracking-tight leading-none">
                    {next ? PRAYER_LABELS[next.key] : "—"}
                  </p>
                  <span className="font-arabic text-base sm:text-lg text-slate-300/80">
                    {next ? PRAYER_META[next.key].arabic : ""}
                  </span>
                </div>
                <p className="mt-2 text-xs sm:text-sm text-slate-300 tabular-nums">
                  {next ? (
                    <CountdownText targetAtMs={next.at.getTime()} prefix="Begins in " />
                  ) : (
                    "Calculating…"
                  )}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-2xl sm:text-4xl font-semibold font-display tabular-nums text-white leading-none">
                  {next ? formatTime(next.at, hour12, location.timezone) : "--:--"}
                </p>
                {location.timezone && (
                  <p className="text-[11px] font-mono text-slate-400 mt-1.5">
                    {location.timezone.split("/").pop()?.replace(/_/g, " ")}
                  </p>
                )}
              </div>
            </div>

            <div className="relative z-10 mt-6 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.round((next?.progress ?? 0) * 100)}%`,
                  background: "linear-gradient(90deg, #38bdf8 0%, #ffffff 100%)",
                }}
              />
            </div>

            <div className="relative z-10 mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
              <span>
                Fajr {settings.fajrAngle}° · Isha {settings.ishaAngle}°
              </span>
              <Link to="/methodology" className="font-semibold text-white hover:text-amber-300 transition">
                Method →
              </Link>
            </div>
          </div>

          {/* Qibla Direction Frosted Card */}
          <Link
            to="/qibla"
            className="menu-btn glass-panel rounded-2xl px-5 py-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-10 rounded-full bg-[#EEF2F6] dark:bg-slate-800 text-[#1E3A8A] dark:text-blue-300 grid place-items-center shrink-0">
                <Compass className="size-[18px]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-deep">Qibla Direction</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {bearing.toFixed(1)}° {compassPointName(bearing)} from true north
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-brand shrink-0">Compass →</span>
          </Link>

          {/* Pray First Frosted Card */}
          <Link
            to="/pray-first"
            className="menu-btn glass-panel rounded-2xl px-5 py-4 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-10 rounded-full bg-[#EEF2F6] dark:bg-slate-800 text-[#1E3A8A] dark:text-blue-300 grid place-items-center shrink-0">
                <ShieldCheck className="size-[18px]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-deep">Pray First App Lock</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pause distracting apps during Salah
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0" />
          </Link>
        </div>

        {/* Right: Today's Prayer Times Card */}
        <div className="lg:col-span-7 flex">
          <div className="glass-panel rounded-3xl overflow-hidden w-full flex flex-col justify-between">
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Sparkles className="size-4 text-brand shrink-0" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-deep truncate">
                  Today&apos;s Prayer Times
                </p>
              </div>
              <Link
                to="/calendar"
                className="menu-btn inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#EEF2F6] dark:bg-slate-800 text-[11px] sm:text-xs font-semibold text-brand hover:bg-[#DBEAFE] transition shrink-0"
              >
                <CalendarDays className="size-3.5" />
                <span>Timetable</span>
              </Link>
            </div>

            <div className="divide-y divide-border flex-1 flex flex-col justify-evenly">
              {PRAYER_ORDER.map((key) => {
                const meta = PRAYER_META[key];
                const Icon = meta.icon;
                const isNext = next?.key === key;
                return (
                  <div
                    key={key}
                    className={`px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3 sm:gap-4 transition-colors ${
                      isNext
                        ? "bg-[#1E3A8A]/[0.07] dark:bg-blue-500/10"
                        : ""
                    }`}
                  >
                    <div
                      className={`size-9 sm:size-10 rounded-full grid place-items-center shrink-0 ${
                        isNext
                          ? "bg-[#1E3A8A] text-white dark:bg-blue-500 dark:text-slate-950"
                          : meta.tint
                      }`}
                    >
                      <Icon className="size-[17px] sm:size-[18px]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-deep text-sm sm:text-base">
                          {PRAYER_LABELS[key]}
                        </p>
                        <span className="font-arabic text-sm text-muted-foreground">
                          {meta.arabic}
                        </span>
                        {isNext && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-900/60 dark:text-blue-200 px-2 py-0.5 rounded-full">
                            Next
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground truncate mt-0.5">
                        {prayerBasis(key, settings)}
                      </p>
                    </div>
                    <p
                      className={`text-base sm:text-xl font-semibold tabular-nums shrink-0 ${
                        isNext
                          ? "text-[#1E3A8A] dark:text-blue-300 font-bold"
                          : "text-deep"
                      }`}
                    >
                      {result ? formatTime(result.times[key], hour12, location.timezone) : "--:--"}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Explore Shareek */}
      <section className="mt-8 sm:mt-10">
        <div className="flex items-center justify-center mb-4 sm:mb-5">
          <span className="px-4 py-1.5 rounded-full bg-[#0F172A] text-white dark:bg-slate-800 text-[11px] font-semibold uppercase tracking-[0.16em]">
            Explore Shareek
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              to: "/quran",
              title: "Noble Quran",
              sub: "604 Mushaf pages & audio",
              icon: BookOpen,
              tint: "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300",
            },
            {
              to: "/duas",
              title: "Adhkar & Duas",
              sub: "Categorized Hisn al-Muslim",
              icon: HandHeart,
              tint: "bg-[#FBF2E9] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300",
            },
            {
              to: "/masjid",
              title: "Masajid Nearby",
              sub: "Find local mosques",
              icon: MapPin,
              tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
            },
            {
              to: "/blogs",
              title: "Articles & Blogs",
              sub: "Reflections & updates",
              icon: FileText,
              tint: "bg-[#EEF2F6] text-[#0F172A] dark:bg-slate-800 dark:text-slate-200",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="menu-btn glass-panel rounded-2xl p-4 sm:p-5 flex flex-col gap-2.5 sm:gap-3.5"
              >
                <div className={`size-10 rounded-full grid place-items-center ${card.tint}`}>
                  <Icon className="size-[18px]" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-deep">{card.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{card.sub}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <LocationDialog open={dialog} onClose={() => setDialog(false)} />
    </main>
  );
}
