import { useEffect, useState } from "react";
import { Loader2, MapPin, Navigation, Search, X } from "lucide-react";
import {
  QUICK_CITIES,
  fetchGeoMetadata,
  reverseGeocode,
  searchPlaces,
  type PlaceResult,
} from "@/lib/geo";
import { useLocationSettings } from "@/context/location";
import { DEFAULT_SETTINGS } from "@/lib/prayer-times";

export function LocationDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    location,
    settings,
    setLocation,
    setSettings,
    detect,
    detecting,
    detectError,
    detectNote,
  } = useLocationSettings();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchErr, setSearchErr] = useState<string | null>(null);
  const [lat, setLat] = useState(String(location.latitude));
  const [lng, setLng] = useState(String(location.longitude));
  const [elev, setElev] = useState(String(Math.round(location.elevation)));
  const [manualErr, setManualErr] = useState<string | null>(null);
  const [applyingManual, setApplyingManual] = useState(false);

  useEffect(() => {
    setLat(String(location.latitude));
    setLng(String(location.longitude));
    setElev(String(Math.round(location.elevation)));
  }, [location]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setSearchErr(null);
      return;
    }
    const id = setTimeout(async () => {
      setSearching(true);
      setSearchErr(null);
      try {
        setResults(await searchPlaces(query));
      } catch {
        setResults([]);
        setSearchErr("Search unavailable offline. Try a quick city or coordinates.");
      } finally {
        setSearching(false);
      }
    }, 320);
    return () => clearTimeout(id);
  }, [query]);

  if (!open) return null;

  const pickPlace = async (r: PlaceResult) => {
    setLocation(r);
    onClose();
    if (!r.utcOffsetSeconds) {
      const meta = await fetchGeoMetadata(r.latitude, r.longitude);
      setLocation({
        ...r,
        elevation: r.elevation || meta.elevation,
        timezone: r.timezone || meta.timezone,
        utcOffsetSeconds: meta.utcOffsetSeconds,
      });
    }
  };

  const applyManual = async () => {
    setManualErr(null);
    const la = Number(lat);
    const ln = Number(lng);
    if (!Number.isFinite(la) || la < -90 || la > 90) {
      setManualErr("Latitude must be between -90 and 90.");
      return;
    }
    if (!Number.isFinite(ln) || ln < -180 || ln > 180) {
      setManualErr("Longitude must be between -180 and 180.");
      return;
    }

    setApplyingManual(true);
    const parsedElev = Number(elev);
    const [placeRes, metaRes] = await Promise.allSettled([
      reverseGeocode(la, ln),
      fetchGeoMetadata(la, ln),
    ]);
    const place = placeRes.status === "fulfilled" ? placeRes.value : null;
    const meta = metaRes.status === "fulfilled" ? metaRes.value : null;

    setLocation({
      name: place?.name ?? "Custom coordinates",
      region: place?.region ?? `${la.toFixed(3)}, ${ln.toFixed(3)}`,
      country: place?.country ?? "",
      latitude: la,
      longitude: ln,
      elevation:
        Number.isFinite(parsedElev) && elev.trim() !== ""
          ? Math.max(parsedElev, 0)
          : Math.max(meta?.elevation ?? 0, 0),
      timezone: meta?.timezone,
      utcOffsetSeconds: meta?.utcOffsetSeconds,
    });
    setApplyingManual(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6">
      <button
        aria-label="Close"
        onClick={onClose}
        className="anim-backdrop absolute inset-0 bg-overlay/50"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Location and calculation method"
        className="anim-sheet-up relative w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-panel border border-hairline p-5 sm:p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-gold font-semibold">
              Location & Method
            </p>
            <h2 className="text-2xl font-semibold text-deep mt-0.5">Where are you praying?</h2>
            <p className="text-xs text-muted-foreground mt-1">
              Active: {location.name}
              {location.region ? `, ${location.region}` : ""}
              {location.timezone ? ` · ${location.timezone}` : ""}
            </p>
            <p className="text-[11px] font-mono text-muted-foreground/80 mt-0.5">
              {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°
              {location.accuracyMeters ? ` (±${location.accuracyMeters} m)` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="menu-btn p-2 rounded-full bg-surface border border-hairline hover:bg-mist text-muted-foreground hover:text-deep cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={detect}
          disabled={detecting}
          className="menu-btn mt-4 w-full inline-flex items-center justify-center gap-2 bg-brand text-primary-foreground text-sm font-semibold px-4 py-3 rounded-2xl hover:bg-brand-soft disabled:opacity-60 cursor-pointer shadow-xs"
        >
          {detecting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>Detecting GPS, elevation & timezone…</span>
            </>
          ) : (
            <>
              <Navigation className="size-4" />
              <span>Use my current location</span>
            </>
          )}
        </button>
        {detectNote && !detectError && (
          <p className="mt-2 text-xs text-brand font-medium">{detectNote}</p>
        )}
        {detectError && <p className="mt-2 text-xs text-destructive">{detectError}</p>}

        {/* Quick Cities */}
        <div className="mt-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-2">
            Quick cities
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CITIES.map((city) => {
              const active =
                Math.abs(city.latitude - location.latitude) < 0.02 &&
                Math.abs(city.longitude - location.longitude) < 0.02;
              return (
                <button
                  key={city.name}
                  type="button"
                  onClick={() => pickPlace(city)}
                  className={`menu-btn px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                    active
                      ? "bg-brand text-primary-foreground border-brand"
                      : "bg-surface border-hairline text-deep hover:bg-mist"
                  }`}
                >
                  {city.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* City Search */}
        <div className="mt-5">
          <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Search any town or city
          </label>
          <div className="relative mt-1.5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Kozhikode, Riyadh, Jakarta, London…"
              className="w-full rounded-2xl border border-input bg-surface pl-10 pr-4 py-2.5 text-sm text-deep outline-none focus:border-brand"
            />
          </div>
          {searching && <p className="mt-2 text-xs text-muted-foreground">Searching…</p>}
          {searchErr && <p className="mt-2 text-xs text-destructive">{searchErr}</p>}
          {results.length > 0 && (
            <ul className="mt-2 rounded-2xl border border-hairline bg-surface divide-y divide-hairline overflow-hidden max-h-52 overflow-y-auto">
              {results.map((r) => (
                <li key={`${r.latitude},${r.longitude},${r.name}`}>
                  <button
                    type="button"
                    onClick={() => pickPlace(r)}
                    className="w-full text-left px-4 py-2.5 hover:bg-mist transition flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-deep">{r.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {[r.region, r.country].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                      {Math.round(r.elevation)} m
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Manual Coordinates */}
        <div className="mt-5">
          <label className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Manual coordinates
          </label>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            <input
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="Latitude"
              inputMode="decimal"
              className="rounded-xl border border-input bg-surface px-3 py-2 text-sm text-deep outline-none focus:border-brand"
            />
            <input
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="Longitude"
              inputMode="decimal"
              className="rounded-xl border border-input bg-surface px-3 py-2 text-sm text-deep outline-none focus:border-brand"
            />
            <input
              value={elev}
              onChange={(e) => setElev(e.target.value)}
              placeholder="Elev (m)"
              inputMode="numeric"
              className="rounded-xl border border-input bg-surface px-3 py-2 text-sm text-deep outline-none focus:border-brand"
            />
          </div>
          {manualErr && <p className="mt-1.5 text-xs text-destructive">{manualErr}</p>}
          <button
            type="button"
            onClick={applyManual}
            disabled={applyingManual}
            className="menu-btn mt-2 w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-brand border border-brand/30 rounded-xl py-2.5 hover:bg-mist cursor-pointer disabled:opacity-60"
          >
            <MapPin className="size-3.5" />
            <span>{applyingManual ? "Resolving timezone & elevation…" : "Apply coordinates"}</span>
          </button>
        </div>

        {/* Method */}
        <div className="mt-5 border-t border-hairline pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-deep">Asr juristic school</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Fajr {settings.fajrAngle}° · Isha {settings.ishaAngle}° · Maghrib +
                {settings.maghribLagMinutes}m
              </p>
            </div>
            <div className="flex gap-1.5">
              {[1, 2].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSettings({ ...settings, asrShadowFactor: f })}
                  className={`menu-btn px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                    settings.asrShadowFactor === f
                      ? "bg-brand text-primary-foreground"
                      : "border border-hairline text-muted-foreground hover:text-deep"
                  }`}
                >
                  {f === 1 ? "Shāfiʿī" : "Ḥanafī"}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSettings(DEFAULT_SETTINGS)}
            className="mt-3 text-xs font-medium text-muted-foreground hover:text-brand transition cursor-pointer"
          >
            Reset method to defaults
          </button>
        </div>
      </div>
    </div>
  );
}
