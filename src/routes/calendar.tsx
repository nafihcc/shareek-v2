import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, FileSpreadsheet, Printer } from "lucide-react";
import { useLocationSettings } from "@/context/location";
import { useNow } from "@/hooks/usePrayerTimes";
import {
  PRAYER_LABELS,
  PRAYER_ORDER,
  computePrayerTimes,
  formatTime,
} from "@/lib/prayer-times";

export const Route = createFileRoute("/calendar")({
  head: () => ({
    meta: [
      { title: "Monthly Prayer Timetable | Shareek" },
      {
        name: "description",
        content:
          "Full-month prayer timetable computed from your coordinates, elevation, and timezone with PDF print and CSV export.",
      },
    ],
  }),
  component: CalendarPage,
});

function CalendarPage() {
  const { location, settings } = useLocationSettings();
  const now = useNow(60_000);
  const [offset, setOffset] = useState(0);

  const base = useMemo(() => {
    const d = now ?? new Date();
    return new Date(d.getFullYear(), d.getMonth() + offset, 1);
  }, [now ? `${now.getFullYear()}-${now.getMonth()}` : null, offset]);

  const rows = useMemo(() => {
    const days = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
    const point = {
      latitude: location.latitude,
      longitude: location.longitude,
      elevation: location.elevation,
      timezone: location.timezone,
      utcOffsetSeconds: location.utcOffsetSeconds,
    };
    return Array.from({ length: days }, (_, i) => {
      // Anchor midday UTC so calendar day parts resolve reliably in target timezone
      const day = new Date(Date.UTC(base.getFullYear(), base.getMonth(), i + 1, 12, 0, 0));
      return { day, times: computePrayerTimes(day, point, settings).times };
    });
  }, [base, location, settings]);

  const todayKey = now ? now.toDateString() : "";
  const monthName = base.toLocaleDateString("en-GB", { month: "long", year: "numeric" });

  const handleDownloadCsv = () => {
    if (!rows.length) return;
    const header = ["Date", "Day", ...PRAYER_ORDER.map((k) => PRAYER_LABELS[k])].join(",");
    const lines = rows.map(({ day, times }) => {
      const dateNum = day.toLocaleDateString("en-GB", { day: "2-digit" });
      const dayName = day.toLocaleDateString("en-GB", { weekday: "short" });
      const prayerTimes = PRAYER_ORDER.map((k) => formatTime(times[k], false, location.timezone));
      return [dateNum, dayName, ...prayerTimes].join(",");
    });
    const csvContent = "data:text/csv;charset=utf-8," + [header, ...lines].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute(
      "download",
      `Shareek_Timetable_${location.name.replace(/\s+/g, "_")}_${monthName.replace(/\s+/g, "_")}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16">
      <div className="hidden print-only mb-6 text-center border-b pb-4">
        <p className="font-arabic text-2xl font-bold">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
        <h1 className="text-2xl font-bold font-display uppercase tracking-wider mt-1">
          Shareek · Monthly Prayer Timetable
        </h1>
        <p className="text-sm font-semibold mt-1">
          {location.name}
          {location.region ? `, ${location.region}` : ""} · {monthName}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">
          Lat {location.latitude.toFixed(4)}°, Lon {location.longitude.toFixed(4)}° · Elevation{" "}
          {Math.round(location.elevation)} m
          {location.timezone ? ` · ${location.timezone}` : ""}
        </p>
      </div>

      <header className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
            Timetable · {location.timezone ?? "Local"}
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
            Monthly Timetable
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {location.name}
            {location.region ? `, ${location.region}` : ""} · Elevation{" "}
            {Math.round(location.elevation)} m
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-panel p-1 rounded-xl border border-hairline">
            <button
              type="button"
              onClick={() => setOffset((o) => o - 1)}
              aria-label="Previous month"
              className="p-2 rounded-lg hover:bg-mist text-muted-foreground hover:text-deep transition cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="min-w-[8.5rem] text-center text-xs sm:text-sm font-semibold text-deep">
              {monthName}
            </span>
            <button
              type="button"
              onClick={() => setOffset((o) => o + 1)}
              aria-label="Next month"
              className="p-2 rounded-lg hover:bg-mist text-muted-foreground hover:text-deep transition cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft transition cursor-pointer"
          >
            <Printer className="size-4" />
            <span>Save PDF</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-hairline bg-panel text-xs font-semibold text-deep hover:bg-mist transition cursor-pointer"
          >
            <FileSpreadsheet className="size-4 text-brand" />
            <span>CSV</span>
          </button>
        </div>
      </header>

      <div className="mt-6 glass-panel rounded-3xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-surface border-b border-hairline text-muted-foreground text-xs">
                <th className="sticky left-0 z-10 bg-surface text-left font-semibold px-3.5 sm:px-5 py-3 shadow-[1px_0_0_var(--border)]">
                  Date
                </th>
                {PRAYER_ORDER.map((k) => (
                  <th key={k} className="text-right font-semibold px-3 sm:px-5 py-3 whitespace-nowrap">
                    {PRAYER_LABELS[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map(({ day, times }) => {
                const isToday = day.toDateString() === todayKey;
                return (
                  <tr key={day.toISOString()} className={isToday ? "bg-brand/[0.07]" : ""}>
                    <td
                      className={`sticky left-0 z-10 px-3.5 sm:px-5 py-2.5 font-medium text-deep whitespace-nowrap text-xs sm:text-sm shadow-[1px_0_0_var(--border)] ${
                        isToday ? "bg-mist font-semibold text-brand" : "bg-surface"
                      }`}
                    >
                      {day.toLocaleDateString("en-GB", { day: "2-digit", weekday: "short" })}
                    </td>
                    {PRAYER_ORDER.map((k) => (
                      <td
                        key={k}
                        className="px-3 sm:px-5 py-2.5 text-right tabular-nums text-deep/85 text-xs sm:text-sm"
                      >
                        {formatTime(times[k], false, location.timezone)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="hidden print-only mt-6 text-xs text-gray-600 border-t pt-3">
        <p className="font-medium">
          Traditional reckoning · Fajr {settings.fajrAngle}° · Isha {settings.ishaAngle}° · Maghrib +
          {settings.maghribLagMinutes} min after visible sunset ·{" "}
          {settings.asrShadowFactor === 1 ? "Shāfiʿī" : "Ḥanafī"} Asr.
        </p>
        <p className="mt-1 text-gray-500">Generated by Shareek (شَرِيك)</p>
      </div>
    </main>
  );
}
