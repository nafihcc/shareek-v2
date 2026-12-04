import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Footprints,
  Info,
  MapPin,
  Navigation,
  RefreshCw,
  Search,
} from "lucide-react";
import { useLocationSettings } from "@/context/location";
import { detectLocationByIp } from "@/lib/geo";
import { getNativeLocation } from "@/lib/native";
import {
  VERIFIED_MASJIDS,
  calculateBearing,
  calculateDistance,
  getBearingLabel,
  queryOverpassNearbyMasjids,
  type Masjid,
} from "@/data/masjids";

export const Route = createFileRoute("/masjid")({
  head: () => ({
    meta: [
      { title: "Nearby Masajid | Shareek" },
      { name: "description", content: "Find nearby mosques with distance, bearing, and directions." },
    ],
  }),
  component: MasjidPage,
});

function MasjidPage() {
  const { location } = useLocationSettings();
  const [radiusKm, setRadiusKm] = useState<number>(5);
  const [masjids, setMasjids] = useState<Masjid[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorNote, setErrorNote] = useState<string | null>(null);
  const [filterQuery, setFilterQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "womens" | "wheelchair">("all");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number }>({
    lat: location.latitude,
    lng: location.longitude,
  });
  const [gpsActive, setGpsActive] = useState(false);

  useEffect(() => {
    setUserCoords({ lat: location.latitude, lng: location.longitude });
    setGpsActive(false);
  }, [location.latitude, location.longitude]);

  const requestDeviceGPS = async () => {
    setErrorNote(null);
    setLoading(true);
    const nativeLoc = getNativeLocation();

    const tryPos = (high: boolean, timeout: number) =>
      new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: high,
          timeout,
          maximumAge: high ? 60000 : 180000,
        });
      });

    try {
      if (typeof navigator !== "undefined" && navigator.geolocation) {
        try {
          const p = await tryPos(true, 6000);
          setUserCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
          setGpsActive(true);
          return;
        } catch {
          try {
            const p = await tryPos(false, 7000);
            setUserCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
            setGpsActive(true);
            return;
          } catch {
            /* fall through */
          }
        }
      }

      if (nativeLoc) {
        setUserCoords({ lat: nativeLoc.latitude, lng: nativeLoc.longitude });
        setGpsActive(true);
        return;
      }

      const ipPlace = await detectLocationByIp();
      if (ipPlace) {
        setUserCoords({ lat: ipPlace.latitude, lng: ipPlace.longitude });
        setGpsActive(true);
        setErrorNote("GPS unavailable; showing masajid near your network location.");
        return;
      }

      setErrorNote("Could not acquire GPS fix. Showing results for your saved city.");
      setLoading(false);
    } catch {
      setErrorNote("Could not acquire GPS fix.");
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function loadData() {
      setLoading(true);
      setErrorNote(null);
      try {
        const live = await queryOverpassNearbyMasjids(userCoords.lat, userCoords.lng, radiusKm);
        if (cancelled) return;
        setMasjids(live);
      } catch {
        if (cancelled) return;
        setErrorNote("Could not reach OpenStreetMap right now. Showing reference masajid.");
        const fallback = VERIFIED_MASJIDS.map((m) => {
          const dist = calculateDistance(userCoords.lat, userCoords.lng, m.lat, m.lng);
          return {
            ...m,
            distanceKm: dist,
            walkingMins: Math.max(1, Math.round(dist * 12)),
            bearing: calculateBearing(userCoords.lat, userCoords.lng, m.lat, m.lng),
          };
        }).sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
        setMasjids(fallback);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadData();
    return () => {
      cancelled = true;
    };
  }, [userCoords.lat, userCoords.lng, radiusKm]);

  const filtered = masjids.filter((m) => {
    const q = filterQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      m.name.toLowerCase().includes(q) ||
      (m.arabicName && m.arabicName.includes(filterQuery)) ||
      (m.address && m.address.toLowerCase().includes(q));
    if (!matchesSearch) return false;
    if (activeTab === "womens") return m.amenities.womensArea === true;
    if (activeTab === "wheelchair") return m.amenities.wheelchair === true;
    return true;
  });

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-9 pb-16">
      <header className="border-b border-hairline pb-6 mb-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
              OpenStreetMap · {gpsActive ? "Live GPS" : location.name}
            </p>
            <h1 className="mt-1 text-3xl sm:text-4xl font-semibold text-deep font-display tracking-tight">
              Masajid Nearby
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void requestDeviceGPS()}
              className={`menu-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                gpsActive
                  ? "bg-brand text-primary-foreground border-brand"
                  : "bg-panel border-hairline text-deep hover:bg-mist"
              }`}
            >
              <Navigation className="size-3.5" />
              <span>{gpsActive ? "GPS Active" : "Use Live GPS"}</span>
            </button>
            <span className="text-xs font-mono px-3 py-2 rounded-xl bg-panel border border-hairline text-muted-foreground">
              {userCoords.lat.toFixed(3)}°, {userCoords.lng.toFixed(3)}°
            </span>
          </div>
        </div>

        {errorNote && <p className="mt-3 text-xs text-destructive">{errorNote}</p>}

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-mist border border-hairline text-xs font-mono">
            {[1, 3, 5, 10, 25].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRadiusKm(r)}
                className={`menu-btn px-3 py-1.5 rounded-lg cursor-pointer ${
                  radiusKm === r
                    ? "bg-brand text-primary-foreground font-semibold"
                    : "text-muted-foreground hover:text-deep"
                }`}
              >
                {r} km
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {(
              [
                ["all", `All (${masjids.length})`],
                ["womens", "Women's Area Tagged"],
                ["wheelchair", "Wheelchair Tagged"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`menu-btn px-3 py-1.5 rounded-xl border font-medium cursor-pointer ${
                  activeTab === id
                    ? "bg-brand/10 border-brand/35 text-brand font-semibold"
                    : "bg-panel border-hairline text-muted-foreground hover:text-deep"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="Filter mosque name…"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              className="w-full rounded-xl border border-input bg-panel pl-9 pr-3 py-2 text-xs text-deep outline-none focus:border-brand"
            />
          </div>
        </div>
      </header>

      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw className="size-6 animate-spin text-brand mx-auto mb-3" />
          <p className="text-xs font-medium text-muted-foreground">
            Searching OpenStreetMap within {radiusKm} km…
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center max-w-md mx-auto">
          <MapPin className="size-8 mx-auto text-muted-foreground mb-2" />
          <p className="text-base font-semibold text-deep">No Masajid Found in {radiusKm} km</p>
          <p className="text-xs text-muted-foreground mt-1">
            Expand the radius or clear active amenity filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setActiveTab("all");
              setRadiusKm(25);
            }}
            className="menu-btn mt-4 px-4 py-2 rounded-xl bg-brand text-primary-foreground text-xs font-semibold cursor-pointer"
          >
            Search 25 km
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const bearingLabel = m.bearing !== undefined ? getBearingLabel(m.bearing) : "N";
            const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}`;
            return (
              <article
                key={m.id}
                className="cv-auto glass-panel rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-hairline">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-deep">
                        {m.distanceKm !== undefined ? `${m.distanceKm} km` : "Nearby"}
                      </span>
                      {m.walkingMins !== undefined && (
                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                          <Footprints className="size-3" />~{m.walkingMins}m
                        </span>
                      )}
                    </div>
                    {m.bearing !== undefined && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-mist text-[11px] font-mono text-brand">
                        <Compass
                          className="size-3"
                          style={{ transform: `rotate(${m.bearing}deg)` }}
                        />
                        {m.bearing}° {bearingLabel}
                      </span>
                    )}
                  </div>

                  <h2 className="text-base font-semibold text-deep leading-snug">{m.name}</h2>
                  {m.arabicName && (
                    <p className="font-arabic text-base text-muted-foreground mt-0.5" dir="rtl">
                      {m.arabicName}
                    </p>
                  )}
                  {m.address && (
                    <p className="mt-2 text-xs text-muted-foreground line-clamp-2 flex items-start gap-1.5">
                      <MapPin className="size-3.5 shrink-0 mt-0.5 text-brand" />
                      <span>{m.address}</span>
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.amenities.jummahPrayer && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand/10 text-brand text-[10px] font-medium">
                        <CheckCircle2 className="size-2.5" /> Jumu&apos;ah
                      </span>
                    )}
                    {m.amenities.womensArea && (
                      <span className="px-2 py-0.5 rounded-md bg-mist text-deep text-[10px] font-medium">
                        Women&apos;s Area
                      </span>
                    )}
                    {m.amenities.wuduFacility && (
                      <span className="px-2 py-0.5 rounded-md bg-mist text-deep text-[10px] font-medium">
                        Wudu
                      </span>
                    )}
                    {m.amenities.parking && (
                      <span className="px-2 py-0.5 rounded-md bg-mist text-deep text-[10px] font-medium">
                        Parking
                      </span>
                    )}
                    {m.amenities.wheelchair && (
                      <span className="px-2 py-0.5 rounded-md bg-mist text-deep text-[10px] font-medium">
                        Wheelchair
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-hairline flex items-center justify-between">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-mono">
                    {m.source === "live" ? "OSM Live" : "Reference"}
                  </span>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="menu-btn inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand text-primary-foreground text-xs font-semibold hover:bg-brand-soft"
                  >
                    <span>Directions</span>
                    <ExternalLink className="size-3" />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <footer className="mt-8 p-4 rounded-2xl bg-panel border border-hairline flex items-start gap-3 text-xs text-muted-foreground">
        <Info className="size-4 shrink-0 text-brand mt-0.5" />
        <p>
          Masjid locations and facility tags come directly from OpenStreetMap contributors. Confirm Jumu&apos;ah and women&apos;s prayer space availability locally when visiting a new mosque.
        </p>
      </footer>
    </main>
  );
}
