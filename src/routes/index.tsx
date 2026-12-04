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

const PRAYER_META: Record<PrayerKey, { icon: typeof Sun; arabic: string }> = {
  fajr: { icon: Moon, arabic: "الفجر" },
  sunrise: { icon: Sunrise, arabic: "الشروق" },
  dhuhr: { icon: Sun, arabic: "الظهر" },
  asr: { icon: Clock, arabic: "العصر" },
  maghrib: { icon: Sunset, arabic: "المغرب" },
  isha: { icon: Moon, arabic: "العشاء" },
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
            <span className="inline-block size-2 rounded-full bg-gold" />
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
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
            className="menu-btn px-3 py-1.5 rounded-full bg-panel border border-hairline text-xs font-semibold text-deep hover:border-brand/40 cursor-pointer"
          >
            {hour12 ? "12-hour" : "24-hour"}
          </button>
          <span className="px-3 py-1.5 rounded-full bg-panel border border-hairline text-xs font-mono text-muted-foreground">
            {Math.round(location.elevation)} m
          </span>
        </div>
      </div>

      {/* Primary Layout */}
      <section className="grid lg:grid-cols-12 gap-5">
        {/* Left: Sacred Mihrab Hero Card + Quick Tools */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <div
            className="relative overflow-hidden rounded-3xl p-6 sm:p-7 text-white shadow-lg border border-gold/25"
            style={{
              background: "linear-gradient(145deg, #0b463d 0%, #0e5a4e 55%, #146c5d 100%)",
            }}
          >
            {/* Subtle Islamic Mihrab & Khatim Ornament Watermark */}
            <svg
              aria-hidden="true"
              viewBox="0 0 220 220"
              className="pointer-events-none absolute -right-10 -top-10 size-52 opacity-[0.12] text-[#f3d89b]"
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
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 text-[11px] uppercase tracking-[0.14em] font-semibold text-[#f3d89b]">
                Next Prayer
              </span>
              <span className="font-arabic text-base text-[#f3d89b]/90" dir="rtl">
                أَقِمِ الصَّلَاةَ
              </span>
            </div>

            <div className="relative z-10 mt-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-4xl sm:text-5xl font-semibold font-display tracking-tight">
                  {next ? PRAYER_LABELS[next.key] : "—"}
                </p>
                <p className="mt-1.5 text-sm text-white/85 tabular-nums">
                  {next ? (
                    <CountdownText targetAtMs={next.at.getTime()} prefix="Begins in " />
                  ) : (
                    "Calculating…"
                  )}
                </p>
              </div>
              <div className="text-right">
                <p className="text-3xl sm:text-4xl font-semibold font-display tabular-nums text-[#f6dfb0]">
                  {next ? formatTime(next.at, hour12, location.timezone) : "--:--"}
                </p>
                {location.timezone && (
                  <p className="text-[11px] font-mono text-white/65 mt-0.5">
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
                  background: "linear-gradient(90deg, #e7c67e 0%, #ffffff 100%)",
                }}
              />
            </div>

            <div className="relative z-10 mt-4 pt-3.5 border-t border-white/15 flex items-center justify-between text-xs text-white/80">
              <span>
                Fajr {settings.fajrAngle}° · Isha {settings.ishaAngle}° · Maghrib +
                {settings.maghribLagMinutes}m
              </span>
              <Link
                to="/methodology"
                className="font-semibold text-[#f3d89b] hover:underline"
              >
                Method →
              </Link>
            </div>
          </div>

          {/* Qibla Card */}
          <Link
            to="/qibla"
            className="menu-btn glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-brand/45"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-11 rounded-2xl bg-gold/15 text-gold grid place-items-center shrink-0">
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
            className="menu-btn glass-panel rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-brand/45"
          >
            <div className="flex items-center gap-3.5">
              <div className="size-11 rounded-2xl bg-brand/12 text-brand grid place-items-center shrink-0">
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
          <div className="glass-panel rounded-3xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-hairline flex items-center justify-between bg-surface/65">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-gold" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-deep">
                  Today&apos;s Prayer Times
                </p>
              </div>
              <Link
                to="/calendar"
                className="menu-btn inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand/10 text-xs font-semibold text-brand hover:bg-brand hover:text-primary-foreground"
              >
                <CalendarDays className="size-3.5" />
                <span>Monthly Timetable</span>
              </Link>
            </div>

            <div className="divide-y divide-hairline">
              {PRAYER_ORDER.map((key) => {
                const meta = PRAYER_META[key];
                const Icon = meta.icon;
                const isNext = next?.key === key;
                const isMaghrib = key === "maghrib";
                return (
                  <div
                    key={key}
                    className={`px-5 sm:px-6 py-3.5 sm:py-4 flex items-center gap-3.5 transition-colors ${
                      isNext
                        ? "bg-brand/[0.08]"
                        : isMaghrib
                          ? "bg-gold/[0.04]"
                          : ""
                    }`}
                  >
                    <div
                      className={`size-10 rounded-2xl grid place-items-center shrink-0 ${
                        isNext
                          ? "bg-brand text-primary-foreground shadow-xs"
                          : isMaghrib
                            ? "bg-gold/15 text-gold"
                            : "bg-mist text-brand"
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
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-gold/18 text-gold px-2 py-0.5 rounded-full">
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
          <span className="text-xs font-arabic text-gold">القرآن والأذكار</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              to: "/quran",
              title: "Noble Quran",
              sub: "604 Mushaf pages & audio",
              icon: BookOpen,
              tint: "bg-brand/12 text-brand",
            },
            {
              to: "/duas",
              title: "Adhkar & Duas",
              sub: "Categorized Hisn al-Muslim",
              icon: HandHeart,
              tint: "bg-gold/15 text-gold",
            },
            {
              to: "/masjid",
              title: "Masajid Nearby",
              sub: "Find local mosques",
              icon: MapPin,
              tint: "bg-sky-600/12 text-sky-700 dark:text-sky-400",
            },
            {
              to: "/blogs",
              title: "Articles & Blogs",
              sub: "Reflections & updates",
              icon: FileText,
              tint: "bg-amber-600/12 text-amber-700 dark:text-amber-400",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.to}
                to={card.to}
                className="menu-btn glass-panel rounded-2xl p-4 sm:p-5 hover:border-brand/45 flex flex-col gap-3"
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
