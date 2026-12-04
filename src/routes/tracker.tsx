import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/tracker")({
  head: () => ({
    meta: [
      { title: "Daily Worship Tracker | Shareek" },
      { name: "description", content: "Log your daily salah, istighfar, Quran pages, and wake-up time." },
    ],
  }),
  component: TrackerPage,
});

interface DayLog {
  swalat: number;
  istighfar: number;
  quran: number;
  wake: string;
}

const KEY = "shareek.tracker";
const EMPTY: DayLog = { swalat: 0, istighfar: 0, quran: 0, wake: "" };

const keyOf = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const wakeMin = (w: string) => {
  if (!w) return null;
  const [h, m] = w.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

const fmtMin = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;

function TrackerPage() {
  const [logs, setLogs] = useState<Record<string, DayLog>>({});
  const [today, setToday] = useState<Date | null>(null);
  const [month, setMonth] = useState<Date | null>(null);
  const [selected, setSelected] = useState<string>("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY) ?? localStorage.getItem("faiz.tracker");
      if (raw) setLogs(JSON.parse(raw) as Record<string, DayLog>);
    } catch {
      /* ignore */
    }
    const t = new Date();
    setToday(t);
    setMonth(new Date(t.getFullYear(), t.getMonth(), 1));
    setSelected(keyOf(t));
  }, []);

  const save = (k: string, patch: Partial<DayLog>) => {
    setLogs((prev) => {
      const next = { ...prev, [k]: { ...EMPTY, ...prev[k], ...patch } };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const entry = { ...EMPTY, ...logs[selected] };

  const cells = useMemo(() => {
    if (!month) return [];
    const first = month.getDay();
    const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [
      ...Array.from({ length: first }, () => null),
      ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
    ];
  }, [month]);

  const stats = useMemo(() => {
    if (!today) return null;
    const avg = (from: number, to: number) => {
      let s = 0, i = 0, q = 0, wSum = 0, wN = 0, n = 0;
      for (let d = from; d < to; d++) {
        const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - d);
        const l = logs[keyOf(day)];
        if (!l) continue;
        n++;
        s += l.swalat;
        i += l.istighfar;
        q += l.quran;
        const w = wakeMin(l.wake);
        if (w != null) {
          wSum += w;
          wN++;
        }
      }
      return n === 0
        ? null
        : { swalat: s / n, istighfar: i / n, quran: q / n, wake: wN ? wSum / wN : null };
    };
    return { recent: avg(0, 7), previous: avg(7, 14) };
  }, [logs, today]);

  const counter = (label: string, field: "swalat" | "istighfar" | "quran", steps: number[]) => (
    <div className="rounded-2xl bg-surface border border-hairline p-4">
      <p className="text-[11px] uppercase tracking-[0.14em] text-brand font-semibold">{label}</p>
      <input
        type="number"
        min={0}
        value={entry[field]}
        onChange={(e) => save(selected, { [field]: Math.max(0, Number(e.target.value) || 0) })}
        className="mt-1.5 w-full bg-transparent text-3xl font-semibold font-display text-deep tabular-nums outline-none"
      />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {steps.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => save(selected, { [field]: Math.max(0, entry[field] + s) })}
            className="px-2.5 py-1 rounded-lg bg-panel border border-hairline text-xs font-semibold text-deep hover:bg-brand hover:text-primary-foreground hover:border-brand transition cursor-pointer"
          >
            {s > 0 ? `+${s}` : s}
          </button>
        ))}
      </div>
    </div>
  );

  const trend = (
    label: string,
    r: number | null | undefined,
    p: number | null | undefined,
    fmt: (v: number) => string,
    lowerIsBetter = false,
  ) => {
    let tone = "text-muted-foreground";
    let note = "Not enough data yet";
    if (r != null && p != null) {
      const diff = r - p;
      const better = lowerIsBetter ? diff < 0 : diff > 0;
      if (Math.abs(diff) < 0.01) {
        note = "Steady";
      } else {
        tone = better ? "text-brand" : "text-destructive";
        note = `${better ? "▲ Improved" : "▼ Dropped"} · ${
          lowerIsBetter
            ? `${Math.round(Math.abs(diff))} min ${diff < 0 ? "earlier" : "later"}`
            : `${diff > 0 ? "+" : "−"}${fmt(Math.abs(diff))}`
        }`;
      }
    } else if (r != null) {
      note = "Keep logging to compare weekly";
    }
    return (
      <div className="glass-panel rounded-2xl p-4 sm:p-5">
        <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground font-semibold">
          {label}
        </p>
        <p className="mt-1.5 text-2xl font-semibold font-display text-deep tabular-nums">
          {r != null ? fmt(r) : "—"}
        </p>
        <p className="text-[11px] text-muted-foreground">
          7-day avg{p != null ? ` · prev ${fmt(p)}` : ""}
        </p>
        <p className={`mt-1.5 text-xs font-semibold ${tone}`}>{note}</p>
      </div>
    );
  };

  const r = stats?.recent;
  const p = stats?.previous;
  const num = (v: number) => (Math.round(v * 10) / 10).toString();
  const selDate = selected ? new Date(selected + "T00:00:00") : null;

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16">
      <h1 className="text-3xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
        Daily Worship Tracker
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Select a day to log your prayers, istighfar, Quran pages, and wake-up time. Data stays private on this device.
      </p>

      <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
        {trend("Prayers / day", r?.swalat, p?.swalat, num)}
        {trend("Istighfar / day", r?.istighfar, p?.istighfar, num)}
        {trend("Quran pages / day", r?.quran, p?.quran, num)}
        {trend("Wake-up time", r?.wake, p?.wake, fmtMin, true)}
      </section>

      <section className="mt-6 grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                month && setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
              }
              aria-label="Previous month"
              className="p-2 rounded-xl bg-mist text-deep hover:bg-brand hover:text-primary-foreground transition cursor-pointer"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="font-semibold text-deep text-sm">
              {month?.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) ?? "…"}
            </span>
            <button
              type="button"
              onClick={() =>
                month && setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
              }
              aria-label="Next month"
              className="p-2 rounded-xl bg-mist text-deep hover:bg-brand hover:text-primary-foreground transition cursor-pointer"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-muted-foreground">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {cells.map((d, i) => {
              if (!d) return <span key={i} />;
              const k = keyOf(d);
              const l = logs[k];
              const done = l ? Math.min(l.swalat, 5) / 5 : 0;
              const isSel = k === selected;
              const isToday = today && k === keyOf(today);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setSelected(k)}
                  className={`aspect-square rounded-xl text-xs sm:text-sm font-semibold flex flex-col items-center justify-center gap-1 border transition cursor-pointer ${
                    isSel
                      ? "bg-brand text-primary-foreground border-brand"
                      : "bg-surface border-hairline text-deep hover:bg-mist"
                  } ${isToday && !isSel ? "ring-2 ring-gold" : ""}`}
                >
                  {d.getDate()}
                  {l && (
                    <span className="h-1 w-5 rounded-full bg-mist overflow-hidden">
                      <span className="block h-full bg-gold" style={{ width: `${done * 100}%` }} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6">
          <p className="text-[11px] uppercase tracking-[0.14em] text-brand font-semibold">
            Selected day
          </p>
          <p className="mt-1 text-xl font-semibold font-display text-deep">
            {selDate?.toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
            }) ?? "…"}
          </p>
          <div className="mt-4 grid gap-3">
            {counter("Prayers (Fard)", "swalat", [-1, 1])}
            {counter("Istighfar", "istighfar", [10, 33, 100, -10])}
            {counter("Quran (pages)", "quran", [1, 5, 20, -1])}
            <div className="rounded-2xl bg-surface border border-hairline p-4">
              <p className="text-[11px] uppercase tracking-[0.14em] text-brand font-semibold">
                Wake-up time
              </p>
              <input
                type="time"
                value={entry.wake}
                onChange={(e) => save(selected, { wake: e.target.value })}
                className="mt-1.5 w-full bg-transparent text-2xl font-semibold font-display text-deep outline-none"
              />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
