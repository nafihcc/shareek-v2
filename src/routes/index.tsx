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

const PRAYER_ICONS: Record<PrayerKey, typeof Sun> = {
  fajr: Moon,
  sunrise: Sunrise,
  dhuhr: Sun,
  asr: Clock,
  maghrib: Sunset,
  isha: Moon,
};

const HOUR12_KEY = "shareek.hour12";

function Home() {
  const { location, settings, isDefault } = useLocationSettings();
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
      {/* Top Location / Date Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            {hijri || "Today"}
          </p>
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
          {isDefault && (
            <button
              type="button"
              onClick={() => setDialog(true)}
              className="mt-1 block text-xs text-brand font-medium hover:underline cursor-pointer"
            >
              Default city shown — tap to detect your location
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleHour12}
            className="px-3 py-1.5 rounded-full bg-panel border border-hairline text-xs font-medium text-muted-foreground hover:text-deep transition cursor-pointer"
          >
            {hour12 ? "12-hour" : "24-hour"}
          </button>
          <span className="px-3 py-1.5 rounded-full bg-panel border border-hairline text-xs font-mono text-muted-foreground">
            {Math.round(location.elevation)} m
          </span>
        </div>
      </div>

      {/* Primary Layout: Next Prayer Card + Daily Timetable */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Left: Next Prayer Focus */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div className="rounded-3xl bg-brand text-primary-foreground p-6 sm:p-7 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.16em] font-semibold opacity-80">
                Next Prayer
              </span>
              {location.timezone && (
                <span className="text-[11px] font-mono opacity-75">
                  {location.timezone.split("/").pop()?.replace(/_/g, " ")}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-4xl sm:text-5xl font-semibold font-display tracking-tight">
                  {next ? PRAYER_LABELS[next.key] : "—"}
                </p>
                <p className="mt-1.5 text-sm opacity-85 tabular-nums">
                  {next ? (
                    <CountdownText targetAtMs={next.at.getTime()} prefix="Starts in " />
                  ) : (
                    "Calculating…"
                  )}
                </p>
              </div>
              <p className="text-3xl sm:text-4xl font-semibold font-display tabular-nums">
                {next ? formatTime(next.at, hour12, location.timezone) : "--:--"}
              </p>
            </div>

            <div className="mt-5 h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-500"
                style={{ width: `${Math.round((next?.progress ?? 0) * 100)}%` }}
              />
            </div>

            <div className="mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between text-xs opacity-80">
              <span>
                Fajr {settings.fajrAngle}° · Isha {settings.ishaAngle}° · Maghrib +{settings.maghribLagMinutes}m
              </span>
              <Link to="/methodology" className="underline underline-offset-2 hover:opacity-100">
                Method
              </Link>
            </div>
          </div>

          {/* Qibla & Quick Summary Card */}
          <Link
            to="/qibla"
            className="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-brand/40 transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-11 rounded-2xl bg-mist grid place-items-center text-brand shrink-0">
                <Compass className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-deep">Qibla Direction</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {bearing.toFixed(1)}° {compassPointName(bearing)} from true north
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-brand shrink-0">Open Compass →</span>
          </Link>

          <Link
            to="/pray-first"
            className="glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-brand/40 transition"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-11 rounded-2xl bg-mist grid place-items-center text-brand shrink-0">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-deep">Pray First App Lock</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Pause distracting apps at prayer time (Android)
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0" />
          </Link>
        </div>

        {/* Right: Today's 6 Prayer Times */}
        <div className="lg:col-span-7">
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-hairline flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Today&apos;s Schedule
              </p>
              <Link
                to="/calendar"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
              >
                <CalendarDays className="size-3.5" />
                <span>Monthly Timetable</span>
              </Link>
            </div>

            <div className="divide-y divide-hairline">
              {PRAYER_ORDER.map((key) => {
                const Icon = PRAYER_ICONS[key];
                const isNext = next?.key === key;
                return (
                  <div
                    key={key}
                    className={`px-5 sm:px-6 py-3.5 sm:py-4 flex items-center gap-3.5 transition-colors ${
                      isNext ? "bg-brand/[0.06]" : ""
                    }`}
                  >
                    <div
                      className={`size-9 rounded-xl grid place-items-center shrink-0 ${
                        isNext
                          ? "bg-brand text-primary-foreground"
                          : "bg-mist text-muted-foreground"
                      }`}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-deep text-sm sm:text-base">
                          {PRAYER_LABELS[key]}
                        </p>
                        {isNext && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-brand/12 text-brand px-2 py-0.5 rounded-full">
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

      {/* Clean Quick Tools Row */}
      <section className="mt-8">
        <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-3">
          Worship & Knowledge
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              to: "/quran",
              title: "Noble Quran",
              sub: "604 Mushaf pages & audio",
              icon: BookOpen,
            },
            {
              to: "/duas",
              title: "Adhkar & Duas",
              sub: "Categorized Hisn al-Muslim",
              icon: HandHeart,
            },
            {
              to: "/masjid",
              title: "Masajid Nearby",
              sub: "Find local mosques",
              icon: MapPin,
            },
            {
              to: "/blogs",
              title: "Articles & Blogs",
              sub: "Reflections & updates",
              icon: FileText,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="glass-panel rounded-2xl p-4 sm:p-5 hover:border-brand/40 transition flex flex-col gap-3"
              >
                <div className="size-10 rounded-xl bg-mist text-brand grid place-items-center">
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
