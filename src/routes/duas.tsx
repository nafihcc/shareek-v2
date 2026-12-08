import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  BookMarked,
  Check,
  CheckCircle2,
  Copy,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Volume2,
} from "lucide-react";
import { AUTHENTIC_ADHKAR, DUA_CATEGORIES, type Supplication } from "@/data/adhkar";

export const Route = createFileRoute("/duas")({
  head: () => ({
    meta: [
      { title: "Adhkar & Duas — Categorized Hisn al-Muslim | Shareek" },
      {
        name: "description",
        content:
          "Categorized authentic supplications from Hisn al-Muslim with morning, evening, salah, masjid, and protection adhkar, saved bookmarks, and daily counts.",
      },
    ],
  }),
  component: DuasPage,
});

const SAVED_KEY = "shareek.duas.saved";
const PROGRESS_KEY = "shareek.duas.progress";

function DuasPage() {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [arabicPx, setArabicPx] = useState(28);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SAVED_KEY);
      if (saved) setSavedIds(JSON.parse(saved) as string[]);

      const rawProg = localStorage.getItem(PROGRESS_KEY);
      if (rawProg) {
        const parsed = JSON.parse(rawProg) as { date: string; counts: Record<string, number> };
        if (parsed.date === new Date().toDateString()) setProgress(parsed.counts);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persistProgress = (counts: Record<string, number>) => {
    setProgress(counts);
    try {
      localStorage.setItem(
        PROGRESS_KEY,
        JSON.stringify({ date: new Date().toDateString(), counts }),
      );
    } catch {
      /* ignore */
    }
  };

  const toggleSaved = (id: string) => {
    const next = savedIds.includes(id)
      ? savedIds.filter((x) => x !== id)
      : [id, ...savedIds];
    setSavedIds(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {
      All: AUTHENTIC_ADHKAR.length,
      Saved: savedIds.length,
    };
    for (const item of AUTHENTIC_ADHKAR) {
      map[item.category] = (map[item.category] ?? 0) + 1;
    }
    return map;
  }, [savedIds.length]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return AUTHENTIC_ADHKAR.filter((item) => {
      const matchesCat =
        selectedCategory === "All"
          ? true
          : selectedCategory === "Saved"
            ? savedIds.includes(item.id)
            : item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        item.transliteration.toLowerCase().includes(q) ||
        item.arabic.includes(q) ||
        item.reference.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, search, savedIds]);

  const incrementCounter = (dua: Supplication) => {
    const current = progress[dua.id] ?? 0;
    if (current >= dua.targetCount) return;
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(15);
    persistProgress({ ...progress, [dua.id]: current + 1 });
  };

  const resetCounter = (id: string) => {
    persistProgress({ ...progress, [id]: 0 });
  };

  const copyToClipboard = (dua: Supplication) => {
    const text = `${dua.title}\n\n${dua.arabic}\n\n${dua.transliteration}\n\n"${dua.translation}"\n\n[${dua.reference}]`;
    void navigator.clipboard?.writeText(text);
    setCopiedId(dua.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const speakDua = (arabic: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(arabic);
      utterance.lang = "ar-SA";
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-9 pb-8 sm:pb-16">
      {/* Header */}
      <header className="border-b border-hairline pb-5 sm:pb-6 mb-5 sm:mb-6">
        <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand">
              Hisn al-Muslim · حصن المسلم
            </p>
            <h1 className="mt-1 text-2xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
              Adhkar & Duas
            </h1>
            <p className="mt-2 text-sm text-muted-foreground max-w-xl leading-relaxed">
              Verified daily supplications arranged by occasion, with saved bookmarks and daily repetition tracking.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-hairline bg-panel">
              <button
                type="button"
                onClick={() => setArabicPx((p) => Math.max(22, p - 2))}
                aria-label="Decrease Arabic font size"
                className="p-2 text-muted-foreground hover:text-deep cursor-pointer"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="px-1.5 text-xs font-mono text-muted-foreground">ع {arabicPx}</span>
              <button
                type="button"
                onClick={() => setArabicPx((p) => Math.min(40, p + 2))}
                aria-label="Increase Arabic font size"
                className="p-2 text-muted-foreground hover:text-deep cursor-pointer"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Scroll Strip + Search */}
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {DUA_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                    active
                      ? "bg-brand text-primary-foreground border-brand"
                      : "bg-panel border-hairline text-deep hover:bg-mist"
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`text-[10px] font-mono ${
                      active ? "opacity-80" : "text-muted-foreground"
                    }`}
                  >
                    {categoryCounts[cat.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search dua or occasion…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-input bg-panel pl-9 pr-3 py-2 text-sm sm:text-xs text-deep placeholder:text-muted-foreground focus:border-brand outline-none"
            />
          </div>
        </div>
      </header>

      {/* Duas List */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center">
          <p className="text-sm font-semibold text-deep">
            {selectedCategory === "Saved"
              ? "No saved duas yet."
              : "No supplications match your search."}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {selectedCategory === "Saved"
              ? "Tap the bookmark icon on any dua to keep it handy here."
              : "Try clearing the search query or choosing All Duas."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((dua) => {
            const count = progress[dua.id] ?? 0;
            const isCompleted = count >= dua.targetCount;
            const pct = Math.min((count / dua.targetCount) * 100, 100);
            const isSaved = savedIds.includes(dua.id);

            return (
              <article
                key={dua.id}
                className={`cv-auto glass-panel rounded-3xl p-5 sm:p-7 transition-colors ${
                  isCompleted ? "border-brand/45" : ""
                }`}
              >
                {/* Meta Bar */}
                <div className="flex items-start justify-between gap-3 border-b border-hairline pb-3.5 mb-4">
                  <div className="min-w-0">
                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-brand">
                      {dua.category}
                    </span>
                    <h2 className="text-base sm:text-lg font-semibold text-deep mt-0.5">
                      {dua.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleSaved(dua.id)}
                      aria-label={isSaved ? "Remove bookmark" : "Save dua"}
                      className={`p-2 rounded-xl transition cursor-pointer ${
                        isSaved
                          ? "text-brand bg-brand/10"
                          : "text-muted-foreground hover:text-deep hover:bg-mist"
                      }`}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="size-4" />
                      ) : (
                        <Bookmark className="size-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => speakDua(dua.arabic)}
                      aria-label="Listen"
                      className="p-2 rounded-xl text-muted-foreground hover:text-deep hover:bg-mist transition cursor-pointer"
                    >
                      <Volume2 className="size-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(dua)}
                      aria-label="Copy"
                      className="p-2 rounded-xl text-muted-foreground hover:text-brand hover:bg-mist transition cursor-pointer"
                    >
                      {copiedId === dua.id ? (
                        <Check className="size-4 text-brand" />
                      ) : (
                        <Copy className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Arabic */}
                <p
                  lang="ar"
                  dir="rtl"
                  style={{ fontSize: `${arabicPx}px`, lineHeight: 2.15 }}
                  className="font-arabic text-right text-deep py-2"
                >
                  {dua.arabic}
                </p>

                {/* Transliteration & Meaning */}
                <p className="mt-3 text-xs sm:text-sm text-muted-foreground italic leading-relaxed">
                  {dua.transliteration}
                </p>
                <p className="mt-2 text-sm sm:text-base text-deep leading-relaxed">
                  &ldquo;{dua.translation}&rdquo;
                </p>

                {(dua.fadilah || dua.contextNotes) && (
                  <div className="mt-4 p-3.5 rounded-2xl bg-surface border border-hairline text-xs text-deep/85 leading-relaxed">
                    {dua.fadilah && (
                      <p>
                        <strong className="text-brand">Virtue:</strong> {dua.fadilah}
                      </p>
                    )}
                    {dua.contextNotes && (
                      <p className={dua.fadilah ? "mt-1 text-muted-foreground" : ""}>
                        {dua.contextNotes}
                      </p>
                    )}
                  </div>
                )}

                {/* Footer & Tally */}
                <div className="mt-5 pt-3.5 border-t border-hairline flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <BookMarked className="size-3.5 text-brand shrink-0" />
                    <span>{dua.reference}</span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <div className="w-20 h-1.5 rounded-full bg-mist overflow-hidden">
                      <div
                        className="h-full bg-brand transition-all duration-200"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-mono font-semibold text-deep tabular-nums">
                      {count}/{dua.targetCount}
                    </span>

                    <button
                      type="button"
                      onClick={() => incrementCounter(dua)}
                      disabled={isCompleted}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        isCompleted
                          ? "bg-brand/10 text-brand border border-brand/25 cursor-default"
                          : "bg-brand text-primary-foreground hover:bg-brand-soft active:scale-95"
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="size-3.5" />
                          <span>Done</span>
                        </>
                      ) : (
                        <span>Count +1</span>
                      )}
                    </button>

                    {count > 0 && (
                      <button
                        type="button"
                        onClick={() => resetCounter(dua.id)}
                        aria-label="Reset count"
                        className="p-2 rounded-xl text-muted-foreground hover:text-deep hover:bg-mist transition cursor-pointer"
                      >
                        <RotateCcw className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
