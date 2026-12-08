import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  Compass,
  List,
  Minus,
  Pause,
  Play,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

export const Route = createFileRoute("/quran")({
  head: () => ({
    meta: [
      { title: "The Noble Quran — Arabic Mushaf & Recitation | Shareek" },
      {
        name: "description",
        content:
          "Read the Holy Quran in Arabic by Mushaf page or full Surah scroll, with bookmarks, Juz navigation, and verse-by-verse recitation.",
      },
    ],
  }),
  component: QuranPage,
});

interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  revelationType?: string;
}

interface Ayah {
  number: number;
  numberInSurah: number;
  text: string;
  audio?: string;
  juz?: number;
  page?: number;
  surah: SurahMeta;
}

interface QuranBookmark {
  id: string;
  type: "page" | "ayah";
  page: number;
  surahNumber: number;
  surahName: string;
  ayahNumber?: number;
  savedAt: string;
}

const BASE = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");

const RECITERS = [
  { id: "ar.alafasy", name: "Mishary Alafasy", image: `${BASE}/reciters/ar.alafasy.jpg`, origin: "Kuwait" },
  { id: "ar.abdurrahmaansudais", name: "Abdur-Rahman As-Sudais", image: `${BASE}/reciters/ar.abdurrahmaansudais.jpg`, origin: "Makkah" },
  { id: "ar.saoodshuraym", name: "Saud Ash-Shuraim", image: `${BASE}/reciters/ar.saoodshuraym.jpg`, origin: "Makkah" },
  { id: "ar.mahermuaiqly", name: "Maher Al-Muaiqly", image: `${BASE}/reciters/ar.mahermuaiqly.jpg`, origin: "Makkah" },
  { id: "ar.husary", name: "Mahmoud Al-Husary", image: `${BASE}/reciters/ar.husary.jpg`, origin: "Egypt" },
  { id: "ar.minshawi", name: "Siddiq Al-Minshawi", image: `${BASE}/reciters/ar.minshawi.jpg`, origin: "Egypt" },
  { id: "ar.abdulbasitmurattal", name: "Abdul Basit", image: `${BASE}/reciters/ar.abdulbasitmurattal.jpg`, origin: "Egypt" },
  { id: "ar.ahmedajamy", name: "Ahmed Al-Ajamy", image: `${BASE}/reciters/ar.ahmedajamy.jpg`, origin: "Saudi Arabia" },
] as const;

const JUZ_START_PAGES = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
  201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

const RECITER_KEY = "shareek.quran.reciter";
const BOOKMARKS_KEY = "shareek.quran.bookmarks";
const LAST_READ_KEY = "shareek.quran.lastRead";
const FONT_SIZE_KEY = "shareek.quran.fontSize";
const FONT_FAMILY_KEY = "shareek.quran.fontFamily";
const CACHE_PREFIX = "shareek.qcache.";

const BISMILLAH_TEXT = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

const toArabicDigits = (value: number) =>
  String(value).replace(/\d/g, (digit) => "٠١٢٣٤٥٦٧٨٩"[Number(digit)] ?? digit);

const initials = (name: string) =>
  name
    .split(/[\s-]+/)
    .filter((w) => !/^(al|as|ash|abdus|abdur)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

function stripLeadingBismillah(text: string, surahNumber: number, numberInSurah: number): string {
  if (numberInSurah !== 1 || surahNumber === 1 || surahNumber === 9) return text;
  const cleaned = text.replace(/^بِسْمِ\s+ٱ?للَّهِ\s+ٱ?لرَّحْمَٰ?نِ\s+ٱ?لرَّحِيمِ\s*/u, "");
  return cleaned || text;
}

function readCache(key: string): Ayah[] | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    return raw ? (JSON.parse(raw) as Ayah[]) : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, data: Ayah[]): void {
  try {
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(CACHE_PREFIX));
    if (keys.length >= 25) localStorage.removeItem(keys[0]!);
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(data));
  } catch {
    /* ignore */
  }
}

function QuranPage() {
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [mode, setMode] = useState<"page" | "scroll">("page");
  const [mushafPage, setMushafPage] = useState(1);
  const [surahNumber, setSurahNumber] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);

  const [panel, setPanel] = useState<"none" | "surahs" | "jump" | "bookmarks">("none");
  const [query, setQuery] = useState("");
  const [pageInput, setPageInput] = useState("1");

  const [reciter, setReciter] = useState<string>("ar.alafasy");
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [playingAll, setPlayingAll] = useState(false);

  const [fontSize, setFontSize] = useState<number>(30);
  const [fontStyle, setFontStyle] = useState<"uthmani" | "naskh">("uthmani");
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);

  const playersRef = useRef<HTMLAudioElement[]>([]);
  const slotRef = useRef(0);
  const stateRef = useRef({ index: null as number | null, all: false, ayahs: [] as Ayah[] });
  const touchStartX = useRef<number | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const savedReciter = localStorage.getItem(RECITER_KEY) ?? localStorage.getItem("faiz.reciter");
      if (savedReciter && RECITERS.some((r) => r.id === savedReciter)) setReciter(savedReciter);

      const savedSize = Number(localStorage.getItem(FONT_SIZE_KEY));
      if (Number.isFinite(savedSize) && savedSize >= 22 && savedSize <= 44) setFontSize(savedSize);

      const savedFont = localStorage.getItem(FONT_FAMILY_KEY);
      if (savedFont === "uthmani" || savedFont === "naskh") setFontStyle(savedFont);

      const rawBookmarks = localStorage.getItem(BOOKMARKS_KEY);
      if (rawBookmarks) setBookmarks(JSON.parse(rawBookmarks) as QuranBookmark[]);

      const rawLast = localStorage.getItem(LAST_READ_KEY);
      if (rawLast) {
        const parsed = JSON.parse(rawLast) as { mode: "page" | "scroll"; page: number; surah: number };
        if (parsed.mode === "scroll" && parsed.surah >= 1 && parsed.surah <= 114) {
          setMode("scroll");
          setSurahNumber(parsed.surah);
        } else if (parsed.page >= 1 && parsed.page <= 604) {
          setMode("page");
          setMushafPage(parsed.page);
          setPageInput(String(parsed.page));
        }
      }
    } catch {
      /* ignore */
    }

    playersRef.current = [new Audio(), new Audio()];
    playersRef.current.forEach((audio, slot) => {
      audio.preload = "auto";
      audio.addEventListener("ended", () => {
        if (slot !== slotRef.current) return;
        const { index, all, ayahs: list } = stateRef.current;
        if (all && index !== null && index < list.length - 1) {
          playAtRef.current(index + 1, true);
        } else {
          setPlayingIndex(null);
          setPlayingAll(false);
        }
      });
      audio.addEventListener("error", () => {
        if (slot !== slotRef.current) return;
        setAudioError("Recitation audio unavailable offline.");
        setPlayingIndex(null);
        setPlayingAll(false);
      });
    });

    return () =>
      playersRef.current.forEach((a) => {
        a.pause();
        a.src = "";
      });
  }, []);

  useEffect(() => {
    try {
      const cached = localStorage.getItem("shareek.quran.surahs");
      if (cached) setSurahs(JSON.parse(cached) as SurahMeta[]);
    } catch {
      /* ignore */
    }

    fetch("https://api.alquran.cloud/v1/surah")
      .then((res) => {
        if (!res.ok) throw new Error("Surah list failed");
        return res.json();
      })
      .then((payload) => {
        const list = payload.data as SurahMeta[];
        setSurahs(list);
        try {
          localStorage.setItem("shareek.quran.surahs", JSON.stringify(list));
        } catch {
          /* ignore */
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setAudioError(null);
    setPlayingIndex(null);
    setPlayingAll(false);
    playersRef.current.forEach((a) => a.pause());

    const cacheKey = `${mode}-${mode === "page" ? mushafPage : surahNumber}-${reciter}`;
    const cached = readCache(cacheKey);
    if (cached && cached.length > 0) {
      setAyahs(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    const endpoint =
      mode === "page"
        ? `https://api.alquran.cloud/v1/page/${mushafPage}/${reciter}`
        : `https://api.alquran.cloud/v1/surah/${surahNumber}/${reciter}`;

    fetch(endpoint)
      .then((res) => {
        if (!res.ok) throw new Error("Quran request failed");
        return res.json();
      })
      .then((payload) => {
        if (cancelled) return;
        const loaded = payload.data.ayahs as Ayah[];
        const normalized =
          mode === "scroll"
            ? loaded.map((ayah) => ({ ...ayah, surah: payload.data as SurahMeta }))
            : loaded;
        setAyahs(normalized);
        writeCache(cacheKey, normalized);
      })
      .catch(() => {
        if (!cancelled && !cached) {
          setError("Could not load this section. Check your internet connection and try again.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    try {
      localStorage.setItem(
        LAST_READ_KEY,
        JSON.stringify({ mode, page: mushafPage, surah: surahNumber }),
      );
    } catch {
      /* ignore */
    }
    setPageInput(String(mushafPage));

    return () => {
      cancelled = true;
    };
  }, [mode, mushafPage, surahNumber, reciter]);

  stateRef.current.ayahs = ayahs;

  const filteredSurahs = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return surahs;
    return surahs.filter((s) =>
      `${s.number} ${s.englishName} ${s.name}`.toLowerCase().includes(term),
    );
  }, [query, surahs]);

  const currentSurah = surahs.find((s) => s.number === surahNumber);
  const pageSurahs = useMemo(
    () =>
      Array.from(
        new Map(ayahs.filter((a) => a.surah).map((a) => [a.surah.number, a.surah])).values(),
      ),
    [ayahs],
  );
  const currentJuz = ayahs[0]?.juz;

  const switchMode = (target: "page" | "scroll") => {
    if (target === mode) return;
    if (target === "scroll") {
      const firstSurah = pageSurahs[0]?.number;
      if (firstSurah) setSurahNumber(firstSurah);
    } else {
      const firstPage = ayahs[0]?.page;
      if (firstPage) setMushafPage(firstPage);
    }
    setMode(target);
  };

  const playAt = useCallback(
    (index: number, continueAll = false) => {
      setAudioError(null);
      const players = playersRef.current;
      const source = ayahs[index]?.audio;
      if (players.length < 2 || !source) return;
      const current = players[slotRef.current]!;
      const other = players[1 - slotRef.current]!;
      current.pause();
      let audio = other;
      if (other.src !== source) {
        audio = current;
        audio.src = source;
      } else {
        slotRef.current = 1 - slotRef.current;
      }
      audio.currentTime = 0;
      stateRef.current.index = index;
      stateRef.current.all = continueAll;
      setPlayingIndex(index);
      setPlayingAll(continueAll);
      void audio.play().catch(() => {
        setAudioError("Could not start recitation audio.");
        setPlayingIndex(null);
        setPlayingAll(false);
      });
      const idle = players[1 - slotRef.current]!;
      const nextSource = ayahs[index + 1]?.audio;
      if (continueAll && nextSource && idle.src !== nextSource) {
        idle.src = nextSource;
        idle.load();
      }
    },
    [ayahs],
  );

  const playAtRef = useRef(playAt);
  playAtRef.current = playAt;

  const toggleAll = () => {
    const audio = playersRef.current[slotRef.current];
    if (playingAll && audio && !audio.paused) {
      audio.pause();
      stateRef.current.all = false;
      setPlayingAll(false);
      return;
    }
    playAt(playingIndex ?? 0, true);
  };

  const toggleAyah = (index: number) => {
    const audio = playersRef.current[slotRef.current];
    if (playingIndex === index && audio && !audio.paused) {
      audio.pause();
      setPlayingIndex(null);
      setPlayingAll(false);
      return;
    }
    playAt(index, false);
  };

  const chooseReciter = (id: string) => {
    playersRef.current.forEach((a) => a.pause());
    setReciter(id);
    try {
      localStorage.setItem(RECITER_KEY, id);
    } catch {
      /* ignore */
    }
  };

  const updateFontSize = (delta: number) => {
    setFontSize((prev) => {
      const next = Math.min(44, Math.max(22, prev + delta));
      try {
        localStorage.setItem(FONT_SIZE_KEY, String(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const toggleFontStyle = () => {
    setFontStyle((prev) => {
      const next = prev === "uthmani" ? "naskh" : "uthmani";
      try {
        localStorage.setItem(FONT_FAMILY_KEY, next);
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const saveBookmarksList = (next: QuranBookmark[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const currentPageBookmarkId = `page-${mushafPage}`;
  const isCurrentBookmarked =
    mode === "page"
      ? bookmarks.some((b) => b.id === currentPageBookmarkId)
      : bookmarks.some((b) => b.id === `surah-${surahNumber}`);

  const toggleCurrentBookmark = () => {
    if (mode === "page") {
      if (isCurrentBookmarked) {
        saveBookmarksList(bookmarks.filter((b) => b.id !== currentPageBookmarkId));
      } else {
        const first = ayahs[0];
        const entry: QuranBookmark = {
          id: currentPageBookmarkId,
          type: "page",
          page: mushafPage,
          surahNumber: first?.surah?.number ?? 1,
          surahName: pageSurahs.map((s) => s.englishName).join(" · ") || `Page ${mushafPage}`,
          savedAt: new Date().toISOString(),
        };
        saveBookmarksList([entry, ...bookmarks]);
      }
    } else {
      const id = `surah-${surahNumber}`;
      if (bookmarks.some((b) => b.id === id)) {
        saveBookmarksList(bookmarks.filter((b) => b.id !== id));
      } else {
        const entry: QuranBookmark = {
          id,
          type: "ayah",
          page: ayahs[0]?.page ?? 1,
          surahNumber,
          surahName: currentSurah?.englishName ?? `Surah ${surahNumber}`,
          savedAt: new Date().toISOString(),
        };
        saveBookmarksList([entry, ...bookmarks]);
      }
    }
  };

  const toggleAyahBookmark = (ayah: Ayah) => {
    const id = `ayah-${ayah.surah.number}-${ayah.numberInSurah}`;
    if (bookmarks.some((b) => b.id === id)) {
      saveBookmarksList(bookmarks.filter((b) => b.id !== id));
    } else {
      const entry: QuranBookmark = {
        id,
        type: "ayah",
        page: ayah.page ?? mushafPage,
        surahNumber: ayah.surah.number,
        surahName: ayah.surah.englishName,
        ayahNumber: ayah.numberInSurah,
        savedAt: new Date().toISOString(),
      };
      saveBookmarksList([entry, ...bookmarks]);
    }
  };

  const goToPage = (page: number) => {
    const clamped = Math.min(604, Math.max(1, page));
    setMode("page");
    setMushafPage(clamped);
    setPanel("none");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectSurah = (num: number) => {
    setMode("scroll");
    setSurahNumber(num);
    setPanel("none");
    setQuery("");
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleStep = (dir: -1 | 1) => {
    if (mode === "page") {
      goToPage(mushafPage + dir);
    } else {
      const nextSurah = Math.min(114, Math.max(1, surahNumber + dir));
      setSurahNumber(nextSurah);
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const arabicFontClass = fontStyle === "uthmani" ? "font-arabic" : "font-naskh";

  return (
    <main ref={topRef} className="max-w-5xl mx-auto px-3.5 sm:px-6 pt-4 sm:pt-8 pb-8 sm:pb-20">
      <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
            Al-Qur&apos;an al-Karim · القرآن الكريم
          </p>
          <h1 className="mt-1 text-2xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
            The Noble Quran
          </h1>
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setPanel(panel === "surahs" ? "none" : "surahs")}
            className={`menu-btn inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 min-h-[40px] py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              panel === "surahs"
                ? "bg-brand text-primary-foreground border-brand"
                : "bg-panel border-hairline text-deep hover:bg-mist"
            }`}
          >
            <Search className="size-3.5 shrink-0" />
            <span>Surahs</span>
          </button>

          <button
            type="button"
            onClick={() => setPanel(panel === "jump" ? "none" : "jump")}
            className={`menu-btn inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 min-h-[40px] py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              panel === "jump"
                ? "bg-brand text-primary-foreground border-brand"
                : "bg-panel border-hairline text-deep hover:bg-mist"
            }`}
          >
            <Compass className="size-3.5 shrink-0" />
            <span className="truncate">Page / Juz</span>
          </button>

          <button
            type="button"
            onClick={() => setPanel(panel === "bookmarks" ? "none" : "bookmarks")}
            className={`menu-btn inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 min-h-[40px] py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
              panel === "bookmarks"
                ? "bg-brand text-primary-foreground border-brand"
                : "bg-panel border-hairline text-deep hover:bg-mist"
            }`}
          >
            <Bookmark className="size-3.5 shrink-0" />
            <span className="truncate">Saved ({bookmarks.length})</span>
          </button>
        </div>
      </div>

      {/* Surah Picker */}
      {panel === "surahs" && (
        <section className="anim-dropdown mt-4 glass-panel rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-deep">Select Surah (114)</h2>
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="p-1.5 rounded-lg hover:bg-mist text-muted-foreground cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by surah name or number (e.g. Kahf, 18, Yasin)…"
              className="w-full rounded-xl border border-input bg-surface pl-9 pr-4 py-2.5 text-sm text-deep outline-none focus:border-brand"
            />
          </div>
          <div className="mt-3 grid max-h-72 overflow-y-auto grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
            {filteredSurahs.map((s) => (
              <button
                key={s.number}
                type="button"
                onClick={() => selectSurah(s.number)}
                className={`menu-btn flex items-center gap-3 px-3 py-2.5 rounded-xl text-left border cursor-pointer ${
                  mode === "scroll" && s.number === surahNumber
                    ? "bg-brand/10 border-brand/30"
                    : "border-transparent hover:bg-mist"
                }`}
              >
                <span className="size-7 rounded-lg bg-mist text-xs font-mono font-semibold text-brand grid place-items-center shrink-0">
                  {s.number}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-deep truncate">{s.englishName}</p>
                  <p className="text-[11px] text-muted-foreground">{s.numberOfAyahs} verses</p>
                </div>
                <span lang="ar" dir="rtl" className="font-arabic text-lg text-deep shrink-0">
                  {s.name.replace("سُورَةُ ", "")}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Jump to Page / Juz */}
      {panel === "jump" && (
        <section className="anim-dropdown mt-4 glass-panel rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-deep">Jump to Mushaf Page or Juz</h2>
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="p-1.5 rounded-lg hover:bg-mist text-muted-foreground cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const num = Number(pageInput);
              if (Number.isFinite(num)) goToPage(num);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="number"
              min={1}
              max={604}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              placeholder="Page 1 – 604"
              className="w-36 rounded-xl border border-input bg-surface px-3.5 py-2 text-sm text-deep outline-none focus:border-brand"
            />
            <button
              type="submit"
              className="menu-btn px-4 py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft cursor-pointer"
            >
              Open Page
            </button>
          </form>

          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">Jump by Juz (1 – 30)</p>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
              {JUZ_START_PAGES.map((startPage, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => goToPage(startPage)}
                  className={`menu-btn py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                    currentJuz === idx + 1 && mode === "page"
                      ? "bg-brand text-primary-foreground border-brand"
                      : "bg-surface border-hairline text-deep hover:bg-mist"
                  }`}
                >
                  Juz {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Bookmarks */}
      {panel === "bookmarks" && (
        <section className="anim-dropdown mt-4 glass-panel rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-deep">Saved Bookmarks</h2>
            <button
              type="button"
              onClick={() => setPanel("none")}
              className="p-1.5 rounded-lg hover:bg-mist text-muted-foreground cursor-pointer"
            >
              <X className="size-4" />
            </button>
          </div>
          {bookmarks.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No bookmarks saved yet. Tap the bookmark icon on any page or verse to save it here.
            </p>
          ) : (
            <ul className="divide-y divide-hairline">
              {bookmarks.map((b) => (
                <li key={b.id} className="py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (b.type === "page") goToPage(b.page);
                      else selectSurah(b.surahNumber);
                    }}
                    className="text-left flex-1 min-w-0 cursor-pointer hover:text-brand transition"
                  >
                    <p className="text-sm font-semibold text-deep truncate">
                      {b.surahName}
                      {b.ayahNumber ? ` · Ayah ${b.ayahNumber}` : ""}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {b.type === "page" ? `Mushaf Page ${b.page}` : `Surah ${b.surahNumber}`}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => saveBookmarksList(bookmarks.filter((x) => x.id !== b.id))}
                    aria-label="Remove bookmark"
                    className="p-2 rounded-lg text-muted-foreground hover:text-destructive hover:bg-mist cursor-pointer"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Reciters Strip */}
      <section className="mt-5" aria-label="Reciters">
        <div className="flex gap-2.5 overflow-x-auto pb-2 no-scrollbar">
          {RECITERS.map((r) => {
            const active = r.id === reciter;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => chooseReciter(r.id)}
                className={`menu-btn flex items-center gap-2.5 px-3 py-2 rounded-2xl border shrink-0 cursor-pointer ${
                  active
                    ? "bg-panel border-brand text-deep shadow-xs ring-1 ring-brand/25"
                    : "bg-panel/70 border-hairline text-muted-foreground hover:text-deep hover:bg-panel"
                }`}
              >
                <div className="relative size-9 rounded-full overflow-hidden bg-mist shrink-0">
                  <img
                    src={r.image}
                    alt={r.name}
                    loading="lazy"
                    className="size-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                  <span className="absolute inset-0 -z-10 grid place-items-center text-[11px] font-semibold text-brand">
                    {initials(r.name)}
                  </span>
                </div>
                <div className="text-left">
                  <p className={`text-xs font-semibold leading-tight ${active ? "text-brand" : "text-deep"}`}>
                    {r.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{r.origin}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Mushaf Card */}
      <section className="mt-4 glass-panel rounded-3xl overflow-hidden border-gold/25">
        <div className="px-3.5 sm:px-6 py-3 sm:py-3.5 border-b border-hairline flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3 bg-surface/75">
          <div className="flex items-center justify-between gap-2">
            <div className="flex rounded-xl bg-mist p-1 border border-hairline">
              <button
                type="button"
                onClick={() => switchMode("page")}
                className={`menu-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  mode === "page" ? "bg-brand text-primary-foreground shadow-2xs" : "text-muted-foreground hover:text-deep"
                }`}
              >
                <BookOpen className="size-3.5" />
                <span>Page</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode("scroll")}
                className={`menu-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  mode === "scroll" ? "bg-brand text-primary-foreground shadow-2xs" : "text-muted-foreground hover:text-deep"
                }`}
              >
                <List className="size-3.5" />
                <span>Surah</span>
              </button>
            </div>

            <button
              type="button"
              onClick={toggleAll}
              disabled={loading || ayahs.length === 0}
              className="sm:hidden menu-btn inline-flex items-center gap-1.5 px-3.5 min-h-[38px] py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
            >
              {playingAll ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              <span>{playingAll ? "Pause" : "Listen"}</span>
            </button>
          </div>

          <div className="text-center">
            <p lang="ar" dir="rtl" className="font-arabic text-xl sm:text-2xl text-deep leading-snug">
              {mode === "page"
                ? pageSurahs.map((s) => s.name).join(" · ") || "القرآن الكريم"
                : currentSurah?.name || "القرآن الكريم"}
            </p>
            <p className="text-[11px] font-medium text-gold">
              {mode === "page"
                ? `Page ${mushafPage} / 604${currentJuz ? ` · Juz ${currentJuz}` : ""}`
                : `${currentSurah?.englishName ?? ""} · ${ayahs.length} verses`}
            </p>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-1.5">
            <button
              type="button"
              onClick={toggleFontStyle}
              title="Switch Arabic typeface"
              className="menu-btn px-3 min-h-[38px] py-1.5 rounded-xl border border-hairline bg-panel text-[11px] font-semibold text-deep hover:bg-mist cursor-pointer"
            >
              {fontStyle === "uthmani" ? "Uthmani" : "Naskh"}
            </button>

            <div className="flex items-center rounded-xl border border-hairline bg-panel">
              <button
                type="button"
                onClick={() => updateFontSize(-2)}
                aria-label="Decrease font size"
                className="p-2 text-muted-foreground hover:text-deep cursor-pointer"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="px-1.5 text-[11px] font-mono text-muted-foreground">{fontSize}</span>
              <button
                type="button"
                onClick={() => updateFontSize(2)}
                aria-label="Increase font size"
                className="p-2 text-muted-foreground hover:text-deep cursor-pointer"
              >
                <Plus className="size-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={toggleCurrentBookmark}
              aria-label="Bookmark this reading position"
              className={`menu-btn p-2 min-h-[38px] min-w-[38px] grid place-items-center rounded-xl border cursor-pointer ${
                isCurrentBookmarked
                  ? "bg-gold/15 border-gold/40 text-gold"
                  : "bg-panel border-hairline text-muted-foreground hover:text-deep"
              }`}
            >
              {isCurrentBookmarked ? (
                <BookmarkCheck className="size-4" />
              ) : (
                <Bookmark className="size-4" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleAll}
              disabled={loading || ayahs.length === 0}
              className="hidden sm:inline-flex menu-btn items-center gap-1.5 px-3 py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft disabled:opacity-50 cursor-pointer"
            >
              {playingAll ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              <span>{playingAll ? "Pause" : "Listen"}</span>
            </button>
          </div>
        </div>

        {/* Top Page Stepper */}
        <div className="px-3.5 sm:px-6 py-2.5 border-b border-hairline flex items-center justify-between gap-2 text-xs bg-panel">
          <button
            type="button"
            disabled={mode === "page" ? mushafPage <= 1 : surahNumber <= 1}
            onClick={() => handleStep(-1)}
            className="menu-btn inline-flex items-center gap-1 min-h-[36px] px-1 font-semibold text-deep disabled:opacity-35 hover:text-brand cursor-pointer shrink-0"
          >
            <ChevronLeft className="size-4" />
            <span>{mode === "page" ? "Prev Page" : "Prev Surah"}</span>
          </button>

          <span className="text-[11px] text-muted-foreground text-center truncate">
            {audioError ? (
              <span className="text-destructive font-medium">{audioError}</span>
            ) : mode === "page" ? (
              "Swipe to turn"
            ) : (
              "Tap verse to play"
            )}
          </span>

          <button
            type="button"
            disabled={mode === "page" ? mushafPage >= 604 : surahNumber >= 114}
            onClick={() => handleStep(1)}
            className="menu-btn inline-flex items-center gap-1 min-h-[36px] px-1 font-semibold text-deep disabled:opacity-35 hover:text-brand cursor-pointer shrink-0"
          >
            <span>{mode === "page" ? "Next Page" : "Next Surah"}</span>
            <ChevronRight className="size-4" />
          </button>
        </div>

        {error && <p className="px-6 py-12 text-center text-sm text-destructive">{error}</p>}
        {loading && (
          <p className="px-6 py-16 text-center text-sm text-muted-foreground">Loading Mushaf…</p>
        )}

        {/* PAGE MODE */}
        {!loading && !error && mode === "page" && (
          <div
            className="quran-page px-4 py-6 sm:px-10 sm:py-10 select-text"
            onTouchStart={(e) => {
              touchStartX.current = e.changedTouches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current == null) return;
              const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(dx) > 60) {
                if (dx < 0 && mushafPage < 604) goToPage(mushafPage + 1);
                if (dx > 0 && mushafPage > 1) goToPage(mushafPage - 1);
              }
            }}
          >
            <div className="max-w-3xl mx-auto rounded-2xl border border-gold/25 bg-panel/45 p-3.5 sm:p-8 shadow-inner">
              <div
                lang="ar"
                dir="rtl"
                style={{ fontSize: `${fontSize}px`, lineHeight: 2.38 }}
                className={`${arabicFontClass} text-justify text-deep`}
              >
                {ayahs.map((ayah, index) => {
                  const isStartOfSurah = ayah.numberInSurah === 1;
                  const cleanText = stripLeadingBismillah(
                    ayah.text,
                    ayah.surah.number,
                    ayah.numberInSurah,
                  );
                  return (
                    <span key={ayah.number}>
                      {isStartOfSurah && (
                        <span className="block my-5 text-center">
                          <span className="block py-2.5 px-4 rounded-2xl bg-mist border border-gold/30 font-arabic text-xl sm:text-2xl text-brand">
                            {ayah.surah.name}
                          </span>
                          {ayah.surah.number !== 1 && ayah.surah.number !== 9 && (
                            <span className="block mt-3 text-deep/90 text-[0.9em]">
                              {BISMILLAH_TEXT}
                            </span>
                          )}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleAyah(index)}
                        className={`inline text-right rounded px-1 transition-colors cursor-pointer ${
                          playingIndex === index ? "bg-gold/20 text-brand" : "hover:bg-mist/80"
                        }`}
                        aria-label={`Play verse ${ayah.numberInSurah}`}
                      >
                        {cleanText}
                        <span className="mx-1.5 inline-block text-[0.68em] text-gold font-semibold select-none">
                          ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                        </span>
                      </button>{" "}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SURAH SCROLL MODE */}
        {!loading && !error && mode === "scroll" && (
          <div className="quran-page divide-y divide-hairline">
            {currentSurah && currentSurah.number !== 1 && currentSurah.number !== 9 && (
              <div className="px-6 py-6 text-center bg-mist/40">
                <p
                  lang="ar"
                  dir="rtl"
                  className={`${arabicFontClass} text-2xl sm:text-3xl text-deep`}
                >
                  {BISMILLAH_TEXT}
                </p>
              </div>
            )}

            {ayahs.map((ayah, index) => {
              const ayahBmId = `ayah-${ayah.surah.number}-${ayah.numberInSurah}`;
              const isAyahBm = bookmarks.some((b) => b.id === ayahBmId);
              const cleanText = stripLeadingBismillah(
                ayah.text,
                ayah.surah.number,
                ayah.numberInSurah,
              );

              return (
                <article
                  key={ayah.number}
                  className={`cv-auto px-4 py-5 sm:px-8 sm:py-6 transition-colors ${
                    playingIndex === index ? "bg-brand/[0.06]" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-mist text-[11px] font-mono font-semibold text-brand">
                        {ayah.surah.number}:{ayah.numberInSurah}
                      </span>
                      {ayah.page && (
                        <span className="text-[11px] text-muted-foreground">p. {ayah.page}</span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleAyahBookmark(ayah)}
                        aria-label="Bookmark verse"
                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                          isAyahBm
                            ? "text-gold bg-gold/15"
                            : "text-muted-foreground hover:text-deep hover:bg-mist"
                        }`}
                      >
                        {isAyahBm ? (
                          <BookmarkCheck className="size-4" />
                        ) : (
                          <Bookmark className="size-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleAyah(index)}
                        aria-label={playingIndex === index ? "Pause verse" : "Play verse"}
                        className={`p-1.5 rounded-lg border transition cursor-pointer ${
                          playingIndex === index
                            ? "bg-brand text-primary-foreground border-brand"
                            : "bg-panel border-hairline text-deep hover:bg-mist"
                        }`}
                      >
                        {playingIndex === index ? (
                          <Pause className="size-3.5" />
                        ) : (
                          <Play className="size-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p
                    lang="ar"
                    dir="rtl"
                    style={{ fontSize: `${fontSize}px`, lineHeight: 2.3 }}
                    className={`${arabicFontClass} text-right text-deep`}
                  >
                    {cleanText}
                    <span className="mr-2 inline-block text-[0.7em] text-gold font-semibold">
                      ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                    </span>
                  </p>
                </article>
              );
            })}
          </div>
        )}

        {/* Bottom Navigation Footer */}
        <footer className="px-3.5 sm:px-6 py-3 sm:py-3.5 border-t border-hairline flex items-center justify-between gap-2 bg-panel">
          <button
            type="button"
            disabled={mode === "page" ? mushafPage <= 1 : surahNumber <= 1}
            onClick={() => handleStep(-1)}
            className="menu-btn inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[40px] py-2 rounded-xl border border-hairline text-xs font-semibold text-deep disabled:opacity-35 hover:bg-mist cursor-pointer"
          >
            <ChevronLeft className="size-4" />
            <span className="sm:hidden">Prev</span>
            <span className="hidden sm:inline">{mode === "page" ? "Previous Page" : "Previous Surah"}</span>
          </button>

          <button
            type="button"
            onClick={() => topRef.current?.scrollIntoView({ behavior: "smooth" })}
            className="inline-flex items-center gap-1 text-xs font-mono text-muted-foreground hover:text-brand cursor-pointer px-2 py-2"
          >
            <ChevronsUp className="size-3.5" />
            <span>{mode === "page" ? `${mushafPage} / 604` : `${surahNumber} / 114`}</span>
          </button>

          <button
            type="button"
            disabled={mode === "page" ? mushafPage >= 604 : surahNumber >= 114}
            onClick={() => handleStep(1)}
            className="menu-btn inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[40px] py-2 rounded-xl border border-hairline text-xs font-semibold text-deep disabled:opacity-35 hover:bg-mist cursor-pointer"
          >
            <span className="sm:hidden">Next</span>
            <span className="hidden sm:inline">{mode === "page" ? "Next Page" : "Next Surah"}</span>
            <ChevronRight className="size-4" />
          </button>
        </footer>
      </section>
    </main>
  );
}
