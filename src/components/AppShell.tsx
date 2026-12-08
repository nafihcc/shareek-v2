import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Clock,
  Compass,
  FileText,
  HandHeart,
  Info,
  LayoutGrid,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useLocationSettings } from "@/context/location";
import { LocationDialog } from "@/components/LocationDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationToggle } from "@/components/NotificationToggle";
import { PrayFirstSync } from "@/components/PrayFirstSync";
import { ShareekLogo } from "@/components/ShareekLogo";
import { IslamicPatternBackground } from "@/components/IslamicPatternBackground";

const DESKTOP_PRIMARY = [
  { to: "/", label: "Prayers" },
  { to: "/quran", label: "Quran" },
  { to: "/duas", label: "Duas" },
  { to: "/qibla", label: "Qibla" },
  { to: "/masjid", label: "Masajid" },
  { to: "/blogs", label: "Blogs" },
] as const;

const MORE_ITEMS = [
  {
    to: "/pray-first",
    label: "Pray First",
    desc: "Adhan & app lock",
    icon: ShieldCheck,
    tint: "bg-[#EEF2F6] text-[#1E3A8A] dark:bg-slate-800 dark:text-blue-300",
  },
  {
    to: "/dhikr",
    label: "Dhikr Counter",
    desc: "Daily tasbih tally",
    icon: Sparkles,
    tint: "bg-[#FBF2E9] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300",
  },
  {
    to: "/tracker",
    label: "Worship Tracker",
    desc: "Log salah & Quran",
    icon: BarChart3,
    tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
  {
    to: "/calendar",
    label: "Timetable",
    desc: "Monthly PDF & CSV",
    icon: CalendarDays,
    tint: "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300",
  },
  {
    to: "/methodology",
    label: "Methodology",
    desc: "Astronomical basis",
    icon: Info,
    tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
  {
    to: "/about",
    label: "About",
    desc: "Contact & support",
    icon: User,
    tint: "bg-[#FBF2E9] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300",
  },
] as const;

const MOBILE_MENU_ITEMS = [
  {
    to: "/masjid",
    label: "Masajid",
    desc: "Nearby mosques",
    icon: MapPin,
    tint: "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300",
  },
  {
    to: "/pray-first",
    label: "Pray First",
    desc: "Adhan & app lock",
    icon: ShieldCheck,
    tint: "bg-[#EEF2F6] text-[#0F172A] dark:bg-slate-800 dark:text-slate-200",
  },
  {
    to: "/blogs",
    label: "Blogs",
    desc: "Articles & notes",
    icon: FileText,
    tint: "bg-[#FBF2E9] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300",
  },
  {
    to: "/dhikr",
    label: "Dhikr",
    desc: "Tasbih counter",
    icon: Sparkles,
    tint: "bg-[#FBF2E9] text-[#B45309] dark:bg-amber-950/50 dark:text-amber-300",
  },
  {
    to: "/tracker",
    label: "Tracker",
    desc: "Daily worship",
    icon: BarChart3,
    tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
  {
    to: "/calendar",
    label: "Timetable",
    desc: "Monthly PDF/CSV",
    icon: CalendarDays,
    tint: "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-950/60 dark:text-blue-300",
  },
  {
    to: "/methodology",
    label: "Methodology",
    desc: "Solar angles",
    icon: Info,
    tint: "bg-[#EEF2F6] text-[#475569] dark:bg-slate-800 dark:text-slate-300",
  },
  {
    to: "/about",
    label: "About",
    desc: "Contact & support",
    icon: User,
    tint: "bg-[#EEF2F6] text-[#0F172A] dark:bg-slate-800 dark:text-slate-200",
  },
] as const;

const MOBILE_TABS = [
  { to: "/", label: "Prayers", icon: Clock },
  { to: "/quran", label: "Quran", icon: BookOpen },
  { to: "/duas", label: "Duas", icon: HandHeart },
  { to: "/qibla", label: "Qibla", icon: Compass },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { location } = useLocationSettings();
  const [locOpen, setLocOpen] = useState(false);
  const [moreDesktop, setMoreDesktop] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const inMore =
    MORE_ITEMS.some((m) => pathname.startsWith(m.to)) ||
    pathname.startsWith("/masjid") ||
    pathname.startsWith("/blogs") ||
    pathname.startsWith("/admin");

  return (
    <div className="relative min-h-screen bg-surface text-deep antialiased pb-24 lg:pb-8 flex flex-col">
      <IslamicPatternBackground />
      <PrayFirstSync />

      {/* Deliberate Frosted Header anchored to grid */}
      <header className="sticky top-0 z-30 bg-panel/85 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0 menu-btn">
            <ShareekLogo className="size-8 sm:size-9 shrink-0 rounded-[10px] sm:rounded-[11px]" />
            <div className="flex flex-col">
              <div className="flex items-baseline gap-1.5">
                <span className="text-base sm:text-lg font-semibold tracking-tight font-display text-deep">
                  Shareek
                </span>
                <span className="text-[11px] sm:text-xs font-arabic text-gold font-medium">شَرِيك</span>
              </div>
              <span className="hidden sm:block text-[9px] uppercase tracking-[0.2em] text-muted-foreground -mt-0.5">
                Prayer · Quran · Sunnah
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Pill */}
          <nav className="hidden lg:flex items-center gap-1 p-1 rounded-full neu-pill text-sm font-medium">
            {DESKTOP_PRIMARY.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeProps={{
                  className: "text-white bg-[#1E3A8A] dark:bg-blue-500 dark:text-slate-950 font-semibold shadow-xs",
                }}
                activeOptions={{ exact: item.to === "/" }}
                className="menu-btn px-3.5 py-1.5 rounded-full text-muted-foreground hover:text-deep"
              >
                {item.label}
              </Link>
            ))}

            {/* Desktop More Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreDesktop((v) => !v)}
                className={`menu-btn inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full cursor-pointer ${
                  MORE_ITEMS.some((m) => pathname.startsWith(m.to))
                    ? "text-white bg-[#1E3A8A] dark:bg-blue-500 dark:text-slate-950 font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-deep"
                }`}
              >
                <span>More</span>
                <ChevronDown
                  className={`size-3.5 transition-transform duration-200 ${
                    moreDesktop ? "rotate-180" : ""
                  }`}
                />
              </button>

              {moreDesktop && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMoreDesktop(false)} />
                  <div className="anim-dropdown origin-top-right absolute right-0 mt-3 w-72 rounded-3xl glass-panel p-2.5 z-50">
                    {MORE_ITEMS.map((item, idx) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMoreDesktop(false)}
                          style={{ animationDelay: `${idx * 24}ms` }}
                          className="anim-menu-item menu-btn flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-mist/80"
                        >
                          <span
                            className={`size-9 rounded-xl grid place-items-center shrink-0 ${item.tint}`}
                          >
                            <Icon className="size-4" />
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-deep">{item.label}</p>
                            <p className="text-[11px] text-muted-foreground">{item.desc}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLocOpen(true)}
              className="menu-btn neu-pill inline-flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 min-h-[36px] py-1.5 rounded-full text-xs font-medium text-deep cursor-pointer max-w-[128px] sm:max-w-[220px]"
              title="Change location or calculation method"
            >
              <MapPin className="size-3.5 text-muted-foreground shrink-0" />
              <span className="truncate">
                {location.name}
                {location.region ? `, ${location.region.split(",")[0]}` : ""}
              </span>
            </button>
            <ThemeToggle />
            <NotificationToggle />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div key={pathname} className="relative z-10 flex-1 anim-page pb-24 lg:pb-0">
        {children}
      </div>

      {/* Desktop Footer */}
      <footer className="relative z-10 hidden lg:block border-t border-border mt-12">
        <div className="max-w-6xl mx-auto px-6 py-7 flex items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>
            Shareek (شَرِيك) · Prayer times, Noble Quran, Hisn al-Muslim Duas, Qibla & daily worship.
          </p>
          <div className="flex items-center gap-5">
            <Link to="/blogs" className="hover:text-brand transition">
              Blogs
            </Link>
            <Link to="/methodology" className="hover:text-brand transition">
              Methodology
            </Link>
            <Link to="/about" className="hover:text-brand transition">
              About & Support
            </Link>
          </div>
        </div>
      </footer>

      {/* Android-first Floating Glass Bottom Dock */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-2.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1 pointer-events-none"
      >
        <div className="pointer-events-auto max-w-md mx-auto bg-panel/92 backdrop-blur-md border border-hairline shadow-(--glass-shadow) rounded-[26px] px-1.5 py-1.5 grid grid-cols-5 gap-0.5">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = tab.to === "/" ? pathname === "/" : pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                onClick={() => setMenuOpen(false)}
                className={`menu-btn flex flex-col items-center justify-center gap-0.5 py-1 rounded-2xl ${
                  active ? "text-brand" : "text-muted-foreground hover:text-deep"
                }`}
              >
                <span
                  className={`px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                    active
                      ? "bg-[#1E3A8A] text-white dark:bg-blue-500 dark:text-slate-950 shadow-sm scale-105"
                      : "bg-transparent"
                  }`}
                >
                  <Icon className="size-[19px]" strokeWidth={active ? 2.2 : 1.8} />
                </span>
                <span
                  className={`text-[10.5px] leading-none mt-0.5 ${
                    active ? "font-semibold text-brand" : "font-medium"
                  }`}
                >
                  {tab.label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={`menu-btn flex flex-col items-center justify-center gap-0.5 py-1 rounded-2xl cursor-pointer ${
              menuOpen || inMore ? "text-brand" : "text-muted-foreground hover:text-deep"
            }`}
          >
            <span
              className={`px-3.5 py-1.5 rounded-full transition-all duration-200 ${
                menuOpen || inMore
                  ? "bg-[#1E3A8A] text-white dark:bg-blue-500 dark:text-slate-950 shadow-sm scale-105"
                  : "bg-transparent"
              }`}
            >
              <LayoutGrid
                className={`size-[19px] transition-transform duration-200 ${
                  menuOpen ? "rotate-45" : ""
                }`}
                strokeWidth={menuOpen || inMore ? 2.2 : 1.8}
              />
            </span>
            <span
              className={`text-[10.5px] leading-none mt-0.5 ${
                menuOpen || inMore ? "font-semibold text-brand" : "font-medium"
              }`}
            >
              Menu
            </span>
          </button>
        </div>
      </nav>

      {/* Animated Mobile Menu Bottom Sheet */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end">
          <button
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="anim-backdrop absolute inset-0 bg-overlay/45"
          />
          <div className="anim-sheet-up relative w-full glass-panel rounded-t-[30px] p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[82vh] overflow-y-auto">
            <div className="w-10 h-1 rounded-full bg-border mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-gold font-semibold">
                  Shareek Menu
                </p>
                <p className="text-lg font-semibold text-deep font-display">All Tools & Pages</p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="menu-btn neu-pill p-2 rounded-full text-muted-foreground cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {MOBILE_MENU_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    style={{ animationDelay: `${idx * 28}ms` }}
                    className={`anim-menu-item menu-btn flex items-center gap-3 p-3.5 rounded-2xl border ${
                      active
                        ? "bg-[#DBEAFE]/70 border-[#1E3A8A]/25 text-brand dark:bg-blue-950/60 dark:border-blue-400/30"
                        : "glass-panel text-deep"
                    }`}
                  >
                    <div className={`size-9 rounded-xl grid place-items-center shrink-0 ${item.tint}`}>
                      <Icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{item.label}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{item.desc}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <LocationDialog open={locOpen} onClose={() => setLocOpen(false)} />
    </div>
  );
}
