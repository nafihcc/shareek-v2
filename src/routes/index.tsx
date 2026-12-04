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

const PRAYER_META: Record<PrayerKey, { icon: typeof Sun; arabic: string; tint: string }> = {
  fajr: {
    icon: Moon,
    arabic: "الفجر",
    tint: "bg-indigo-500/12 text-indigo-600 dark:text-indigo-400",
  },
  sunrise: {
    icon: Sunrise,
    arabic: "الشروق",
    tint: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
  },
  dhuhr: {
    icon: Sun,
    arabic: "الظهر",
    tint: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  },
  asr: {
    icon: Clock,
    arabic: "العصر",
    tint: "bg-cyan-500/12 text-cyan-600 dark:text-cyan-400",
  },
  maghrib: {
    icon: Sunset,
    arabic: "المغرب",
    tint: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
  },
  isha: {
    icon: Moon,
    arabic: "العشاء",
    tint: "bg-violet-500/12 text-violet-600 dark:text-violet-400",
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
    <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-10">
      {/* Top Location & Hijri Date Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-block size-2 rounded-full bg-brand" />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              {hijri || "Today"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDialog(true)}
            className="mt-0.5 inline-flex items-center gap-1.5 text-left group cursor-pointer"
          >
            <h1 className="text-2xl sm:text-3xl font-semibold text-deep font-display tracking-tight group-hover:text-brand transition-colors">
              {location.name}
              {location.region ? `, ${location.region}` : ""}
            </h1>
            <ChevronRight className="size-5 text-muted-foreground group-hover:text-brand transition-colors" />
          </button>
          {isDefault && !detecting && (
            <button
              type="button"
              onClick={() => setDialog(true)}
              className="mt-1 block text-xs text-brand font-semibold hover:underline cursor-pointer"
            >
              Showing Kozhikode · Tap to detect your location →
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleHour12}
            className="menu-btn neu-pill px-3.5 py-1.5 rounded-full text-xs font-semibold text-deep cursor-pointer"
          >
            {hour12 ? "12-hour" : "24-hour"}
          </button>
          <span className="neu-inset px-3.5 py-1.5 rounded-full text-xs font-mono text-muted-foreground">
            {Math.round(location.elevation)} m
          </span>
        </div>
      </div>

      {/* Primary Layout */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Left: Royal Cobalt-Indigo Neo-Glass Hero Card + Quick Tools */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div
            className="relative overflow-hidden rounded-[28px] p-6 sm:p-7 text-white shadow-xl border border-white/25"
            style={{
              background: "linear-gradient(135deg, #1e3a8a 0%, #2563eb 52%, #4f46e5 100%)",
              boxShadow: "0 18px 38px -14px rgba(37, 99, 235, 0.45)",
            }}
          >
            {/* Subtle Geometric Star & Arch Watermark */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              className="pointer-events-none absolute -right-10 -top-10 size-52 opacity-[0.15] text-sky-200"
            >
              <circle cx="110" cy="110" r="95" fill="none" stroke="currentColor" strokeWidth="1.2" />
              <rect
                x="45"
                y="45"
                width="130"
                height="130"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <rect
                x="45"
                y="45"
                width="130"
                height="130"
                transform="rotate(45 110 110)"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M110 26 C80 56 70 84 70 118 L150 118 C150 84 140 56 110 26 Z"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
              />
            </svg>

            <div className="relative z-10 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] uppercase tracking-[0.14em] font-semibold text-sky-100">
                Next Prayer
              </span>
              <span className="font-arabic text-base text-sky-100/90" dir="rtl">
                أَقِمِ الصَّلَاةَ
              </span>
            </div>

            <div className="relative z-10 mt-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-4xl sm:text-5xl font-semibold font-display tracking-tight">
                  {next ? PRAYER_LABELS[next.key] : "—"}
                </p>
                <p className="mt-1.5 text-sm text-sky-100 tabular-nums">
                  {next ? (
                    <CountdownText targetAtMs={next.at.getTime()} prefix="Begins in " />
                  ) : (
                    "Calculating…"
                  )}
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl sm:text-4xl font-semibold font-display tabular-nums text-white">
                  {next ? formatTime(next.at, hour12, location.timezone) : "--:--"}
                </p>
                {location.timezone && (
                  <p className="text-[11px] font-mono text-sky-100/75 mt-0.5">
                    {location.timezone.split("/").pop()?.replace(/_/g, " ")}
                  </p>
                )}
              </div>
            </div>

            <div className="relative z-10 mt-5 h-2 rounded-full bg-black/25 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.round((next?.progress ?? 0) * 100)}%`,
                  background: "linear-gradient(90deg, #38bdf8 0%, #ffffff 100%)",
                }}
              />
            </div>

            <div className="relative z-10 mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between text-xs text-sky-100/85">
              <span>
                Fajr {settings.fajrAngle}° · Isha {settings.ishaAngle}° · Maghrib +
                {settings.maghribLagMinutes}m
              </span>
              <Link to="/methodology" className="font-semibold text-white hover:underline">
                Method →
              </Link>
            </div>
          </div>

          {/* Qibla Card */}
          <Link
            to="/qibla"
            className="menu-btn glass-panel rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-11 rounded-2xl neu-inset text-sky-600 dark:text-sky-400 grid place-items-center shrink-0">
                <Compass className="size-5" />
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

          {/* Pray First Card */}
          <Link
            to="/pray-first"
            className="menu-btn glass-panel rounded-[22px] p-4 sm:p-5 flex items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-11 rounded-2xl neu-inset text-indigo-600 dark:text-indigo-400 grid place-items-center shrink-0">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-deep">Pray First App Lock</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pause distracting apps during Salah (Android)
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0" />
          </Link>
        </div>

        {/* Right: Today's Prayer Schedule */}
        <div className="lg:col-span-7">
          <div className="glass-panel rounded-[28px] overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-hairline flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-brand" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-deep">
                  Today&apos;s Prayer Times
                </p>
              </div>
              <Link
                to="/calendar"
                className="menu-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand/12 text-xs font-semibold text-brand hover:bg-brand hover:text-white"
              >
                <CalendarDays className="size-3.5" />
                <span>Monthly Timetable</span>
              </Link>
            </div>

            <div className="divide-y divide-border">
              {PRAYER_ORDER.map((key) => {
                const meta = PRAYER_META[key];
                const Icon = meta.icon;
                const isNext = next?.key === key;
                return (
                  <div
                    key={key}
                    className={`px-5 sm:px-6 py-3.5 sm:py-4 flex items-center gap-3.5 transition-colors ${
                      isNext ? "bg-brand/[0.08]" : ""
                    }`}
                  >
                    <div
                      className={`size-10 rounded-2xl grid place-items-center shrink-0 ${
                        isNext
                          ? "bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20"
                          : meta.tint
                      }`}
                    >
                      <Icon className="size-4" />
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
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-brand/15 text-brand px-2 py-0.5 rounded-full">
                            Next
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {prayerBasis(key, settings)}
                      </p>
                    </div>
                    <p
                      className={`text-lg sm:text-xl font-semibold font-display tabular-nums ${
                        isNext ? "text-brand" : "text-deep"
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

      {/* Worship & Knowledge Cards */}
      <section className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Explore Shareek
          </h2>
          <span className="text-xs font-arabic text-brand">القرآن والأذكار</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {[
            {
              to: "/quran",
              title: "Noble Quran",
              sub: "604 Mushaf pages & audio",
              icon: BookOpen,
              tint: "bg-blue-500/14 text-blue-600 dark:text-blue-400",
            },
            {
              to: "/duas",
              title: "Adhkar & Duas",
              sub: "Categorized Hisn al-Muslim",
              icon: HandHeart,
              tint: "bg-violet-500/14 text-violet-600 dark:text-violet-400",
            },
            {
              to: "/masjid",
              title: "Masajid Nearby",
              sub: "Find local mosques",
              icon: MapPin,
              tint: "bg-sky-500/14 text-sky-600 dark:text-sky-400",
            },
            {
              to: "/blogs",
              title: "Articles & Blogs",
              sub: "Reflections & updates",
              icon: FileText,
              tint: "bg-indigo-500/14 text-indigo-600 dark:text-indigo-400",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="menu-btn glass-panel rounded-[22px] p-4 sm:p-5 flex flex-col gap-3"
              >
                <div className={`size-10 rounded-xl grid place-items-center ${card.tint}`}>
                  <Icon className="size-5" />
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
