import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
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
  BarChart3,
  X,
} from "lucide-react";
import { useLocationSettings } from "@/context/location";
import { LocationDialog } from "@/components/LocationDialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { NotificationToggle } from "@/components/NotificationToggle";
import { PrayFirstSync } from "@/components/PrayFirstSync";
import { ShareekLogo } from "@/components/ShareekLogo";

const DESKTOP_PRIMARY = [
  { to: "/", label: "Prayers" },
  { to: "/quran", label: "Quran" },
  { to: "/duas", label: "Duas" },
  { to: "/qibla", label: "Qibla" },
  { to: "/masjid", label: "Masajid" },
  { to: "/blogs", label: "Blogs" },
] as const;

const MORE_ITEMS = [
  { to: "/pray-first", label: "Pray First", desc: "Adhan & app lock", icon: ShieldCheck },
  { to: "/dhikr", label: "Dhikr Counter", desc: "Daily tasbih tally", icon: Sparkles },
  { to: "/tracker", label: "Worship Tracker", desc: "Log salah & Quran", icon: BarChart3 },
  { to: "/calendar", label: "Monthly Timetable", desc: "Print PDF & CSV", icon: CalendarDays },
  { to: "/methodology", label: "Methodology", desc: "Astronomical basis", icon: Info },
  { to: "/about", label: "About", desc: "Contact & support", icon: User },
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

  const inMore = MORE_ITEMS.some((m) => pathname.startsWith(m.to)) || pathname.startsWith("/masjid") || pathname.startsWith("/blogs") || pathname.startsWith("/admin");

  return (
    <div className="min-h-screen bg-surface text-deep antialiased pb-24 lg:pb-8 flex flex-col">
      <PrayFirstSync />

      {/* Sticky Minimal Top Header */}
      <header className="sticky top-0 z-30 bg-panel/95 border-b border-hairline">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <ShareekLogo className="size-8 sm:size-9 shrink-0" />
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-semibold tracking-tight font-display text-deep">
                Shareek
              </span>
              <span className="text-xs font-arabic text-brand/85">شَرِيك</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 text-sm font-medium">
            {DESKTOP_PRIMARY.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeProps={{ className: "text-brand bg-brand/10 font-semibold" }}
                activeOptions={{ exact: item.to === "/" }}
                className="px-3 py-1.5 rounded-lg text-muted-foreground hover:text-deep hover:bg-mist transition"
              >
                {item.label}
              </Link>
            ))}

            {/* Desktop More Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreDesktop((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition cursor-pointer ${
                  MORE_ITEMS.some((m) => pathname.startsWith(m.to))
                    ? "text-brand bg-brand/10 font-semibold"
                    : "text-muted-foreground hover:text-deep hover:bg-mist"
                }`}
              >
                <span>More</span>
                <ChevronDown className="size-3.5" />
              </button>

              {moreDesktop && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMoreDesktop(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-panel border border-hairline shadow-xl p-2 z-50">
                    {MORE_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMoreDesktop(false)}
                          className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-mist transition"
                        >
                          <Icon className="size-4 text-brand shrink-0" />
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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-hairline hover:border-brand/40 text-xs font-medium text-deep transition cursor-pointer max-w-[155px] sm:max-w-[220px]"
              title="Change location or calculation method"
            >
              <MapPin className="size-3.5 text-brand shrink-0" />
              <span className="truncate">{location.name}</span>
            </button>
            <NotificationToggle />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Route View */}
      <div className="flex-1">{children}</div>

      {/* Desktop Footer */}
      <footer className="hidden lg:block border-t border-hairline mt-12">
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

      {/* Android-first Bottom Navigation Bar (5 clean tabs) */}
      <nav
        aria-label="Primary navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-panel border-t border-hairline px-2 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active =
              tab.to === "/" ? pathname === "/" : pathname.startsWith(tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                onClick={() => setMenuOpen(false)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition ${
                  active ? "text-brand" : "text-muted-foreground hover:text-deep"
                }`}
              >
                <span
                  className={`px-3 py-0.5 rounded-full transition ${
                    active ? "bg-brand/12" : ""
                  }`}
                >
                  <Icon className="size-5" strokeWidth={active ? 2.2 : 1.8} />
                </span>
                <span className={`text-[11px] leading-none ${active ? "font-semibold" : "font-medium"}`}>
                  {tab.label}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl transition cursor-pointer ${
              menuOpen || inMore ? "text-brand" : "text-muted-foreground hover:text-deep"
            }`}
          >
            <span
              className={`px-3 py-0.5 rounded-full transition ${
                menuOpen || inMore ? "bg-brand/12" : ""
              }`}
            >
              <LayoutGrid className="size-5" strokeWidth={menuOpen || inMore ? 2.2 : 1.8} />
            </span>
            <span className={`text-[11px] leading-none ${menuOpen || inMore ? "font-semibold" : "font-medium"}`}>
              Menu
            </span>
          </button>
        </div>
      </nav>

      {/* Mobile Menu Sheet */}
      {menuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex items-end">
          <button
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-overlay/45"
          />
          <div className="relative w-full bg-panel border-t border-hairline rounded-t-3xl p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] max-h-[82vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-brand font-semibold">
                  Shareek Menu
                </p>
                <p className="text-base font-semibold text-deep font-display">All Tools & Pages</p>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-2 rounded-full hover:bg-mist text-muted-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { to: "/masjid", label: "Masajid", desc: "Nearby mosques", icon: MapPin },
                { to: "/pray-first", label: "Pray First", desc: "Adhan & app lock", icon: ShieldCheck },
                { to: "/blogs", label: "Blogs", desc: "Articles & notes", icon: FileText },
                { to: "/dhikr", label: "Dhikr", desc: "Tasbih counter", icon: Sparkles },
                { to: "/tracker", label: "Tracker", desc: "Daily worship", icon: BarChart3 },
                { to: "/calendar", label: "Timetable", desc: "Monthly PDF/CSV", icon: CalendarDays },
                { to: "/methodology", label: "Methodology", desc: "Solar angles", icon: Info },
                { to: "/about", label: "About", desc: "Contact & support", icon: User },
              ].map((item) => {
                const Icon = item.icon;
                const active = pathname.startsWith(item.to);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border transition ${
                      active
                        ? "bg-brand/10 border-brand/30 text-brand"
                        : "bg-surface border-hairline text-deep hover:bg-mist"
                    }`}
                  >
                    <div className="size-9 rounded-xl bg-panel border border-hairline grid place-items-center shrink-0 text-brand">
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
