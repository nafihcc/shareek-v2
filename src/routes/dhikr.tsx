import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";

export const Route = createFileRoute("/dhikr")({
  head: () => ({
    meta: [
      { title: "Dhikr Counter — Tasbih | Shareek" },
      { name: "description", content: "Clean daily tasbih counter with targets and vibration feedback." },
    ],
  }),
  component: DhikrPage,
});

interface Preset {
  id: string;
  arabic: string;
  translit: string;
  meaning: string;
  target: number;
}

const PRESETS: Preset[] = [
  { id: "subhanallah", arabic: "سُبْحَانَ اللّٰه", translit: "SubḥānAllāh", meaning: "Glory be to Allah", target: 33 },
  { id: "alhamdulillah", arabic: "اَلْحَمْدُ لِلّٰه", translit: "Alḥamdulillāh", meaning: "All praise is for Allah", target: 33 },
  { id: "allahuakbar", arabic: "اَللّٰهُ أَكْبَر", translit: "Allāhu Akbar", meaning: "Allah is the Greatest", target: 34 },
  { id: "istighfar", arabic: "أَسْتَغْفِرُ اللّٰه", translit: "Astaghfirullāh", meaning: "I seek Allah's forgiveness", target: 100 },
  { id: "salawat", arabic: "اَللّٰهُمَّ صَلِّ عَلَىٰ مُحَمَّد", translit: "Ṣalawāt", meaning: "Blessings upon the Prophet ﷺ", target: 100 },
  { id: "tahlil", arabic: "لَا إِلٰهَ إِلَّا اللّٰه", translit: "Lā ilāha illallāh", meaning: "There is no deity except Allah", target: 100 },
];

const STORE_KEY = "shareek.dhikr";

function DhikrPage() {
  const [activeId, setActiveId] = useState<string>(PRESETS[0]!.id);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY) ?? localStorage.getItem("faiz.dhikr");
      if (raw) {
        const parsed = JSON.parse(raw) as { date: string; counts: Record<string, number> };
        if (parsed.date === new Date().toDateString()) setCounts(parsed.counts);
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(
        STORE_KEY,
        JSON.stringify({ date: new Date().toDateString(), counts }),
      );
    } catch {
      /* ignore */
    }
  }, [counts, loaded]);

  const active = PRESETS.find((p) => p.id === activeId)!;
  const count = counts[activeId] ?? 0;
  const progress = Math.min(count / active.target, 1);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const isCompleted = count >= active.target;

  const bump = (delta: number) => {
    setCounts((prev) => ({ ...prev, [activeId]: Math.max((prev[activeId] ?? 0) + delta, 0) }));
    if (delta > 0 && typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate?.(12);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
        Dhikr · الذِّكْر
      </p>
      <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
        Tasbih Counter
      </h1>
      <p className="mt-2 text-sm text-muted-foreground max-w-xl">
        Tap the ring to count. Daily totals are saved locally and reset at midnight.
      </p>

      <div className="mt-6 grid lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 glass-panel rounded-3xl p-6 sm:p-8 flex flex-col items-center">
          <div className="text-center">
            <p className="font-arabic text-3xl sm:text-4xl text-deep leading-loose" dir="rtl">
              {active.arabic}
            </p>
            <p className="mt-1 text-sm font-semibold text-deep">{active.translit}</p>
            <p className="text-xs text-muted-foreground">{active.meaning}</p>
          </div>

          <button
            type="button"
            onClick={() => bump(1)}
            aria-label={`Count ${active.translit}`}
            className="mt-7 relative size-56 rounded-full grid place-items-center select-none cursor-pointer active:scale-[0.97] transition-transform"
          >
            <div className="absolute inset-0 rounded-full bg-mist border border-hairline" />
            <div
              className="absolute inset-0 rounded-full transition-all duration-200"
              style={{
                background: `conic-gradient(var(--brand) 0deg, var(--brand) ${progress * 360}deg, transparent ${progress * 360}deg)`,
              }}
            />
            <div className="relative size-44 rounded-full bg-panel border border-hairline grid place-items-center shadow-xs">
              <div className="text-center">
                <p className="text-6xl font-semibold text-deep font-display tabular-nums tracking-tight">
                  {count}
                </p>
                <p className="text-[11px] uppercase tracking-widest text-muted-foreground mt-1 font-semibold">
                  {isCompleted ? "Completed ✓" : `/ ${active.target}`}
                </p>
              </div>
            </div>
          </button>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => bump(-1)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-hairline text-muted-foreground hover:text-deep hover:bg-mist transition cursor-pointer"
            >
              <Undo2 className="size-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={() => setCounts((prev) => ({ ...prev, [activeId]: 0 }))}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-hairline text-muted-foreground hover:text-deep hover:bg-mist transition cursor-pointer"
            >
              <RotateCcw className="size-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-3">
          <div className="glass-panel rounded-3xl p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Today · {total} total
            </p>
            <ul className="mt-3 space-y-1.5">
              {PRESETS.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setActiveId(p.id)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-2xl border transition cursor-pointer ${
                      p.id === activeId
                        ? "bg-brand/10 border-brand/30"
                        : "border-transparent hover:bg-mist"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-deep">{p.translit}</span>
                      <span className="text-xs font-mono text-muted-foreground tabular-nums">
                        {counts[p.id] ?? 0}/{p.target}
                      </span>
                    </div>
                    <p className="font-arabic text-base text-muted-foreground mt-0.5" dir="rtl">
                      {p.arabic}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => setCounts({})}
            className="w-full text-xs font-medium text-muted-foreground hover:text-destructive transition py-2 cursor-pointer"
          >
            Clear all counts for today
          </button>
        </div>
      </div>
    </main>
  );
}
