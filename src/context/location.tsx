import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_SETTINGS, type MethodSettings } from "@/lib/prayer-times";
import { detectLocationByIp, fetchGeoMetadata, reverseGeocode } from "@/lib/geo";
import { getNativeLocation } from "@/lib/native";

export interface SavedLocation {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation: number;
  timezone?: string;
  utcOffsetSeconds?: number;
}

const FALLBACK: SavedLocation = {
  name: "Kozhikode",
  region: "Kerala",
  country: "India",
  latitude: 11.2588,
  longitude: 75.7804,
  elevation: 12,
  timezone: "Asia/Kolkata",
  utcOffsetSeconds: 19800,
};

const LOC_KEY = "shareek.location";
const LEGACY_LOC_KEY = "faiz.location";
const SET_KEY = "shareek.settings";
const LEGACY_SET_KEY = "faiz.settings";

interface LocationContextValue {
  location: SavedLocation;
  isDefault: boolean;
  settings: MethodSettings;
  detecting: boolean;
  detectError: string | null;
  detectNote: string | null;
  setLocation: (loc: SavedLocation) => void;
  setSettings: (s: MethodSettings) => void;
  detect: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

function getBrowserPosition(options: PositionOptions): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocationState] = useState<SavedLocation>(FALLBACK);
  const [isDefault, setIsDefault] = useState(true);
  const [settings, setSettingsState] = useState<MethodSettings>(DEFAULT_SETTINGS);
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [detectNote, setDetectNote] = useState<string | null>(null);

  const setLocation = useCallback((loc: SavedLocation) => {
    setLocationState(loc);
    setIsDefault(false);
    setDetectError(null);
    try {
      window.localStorage.setItem(LOC_KEY, JSON.stringify(loc));
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setSettings = useCallback((s: MethodSettings) => {
    setSettingsState(s);
    try {
      window.localStorage.setItem(SET_KEY, JSON.stringify(s));
    } catch {
      /* storage unavailable */
    }
  }, []);

  const enrichAndSave = useCallback(
    async (latitude: number, longitude: number, altitude: number | null, note?: string) => {
      const initialElev = altitude != null && Number.isFinite(altitude) ? Math.max(altitude, 0) : 0;
      setLocation({
        name: "Locating…",
        region: `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`,
        country: "",
        latitude,
        longitude,
        elevation: initialElev,
      });

      const [placeRes, metaRes] = await Promise.allSettled([
        reverseGeocode(latitude, longitude),
        fetchGeoMetadata(latitude, longitude),
      ]);

      const place = placeRes.status === "fulfilled" ? placeRes.value : null;
      const meta = metaRes.status === "fulfilled" ? metaRes.value : null;

      setLocation({
        name: place?.name ?? "Current location",
        region: place?.region ?? `${latitude.toFixed(3)}, ${longitude.toFixed(3)}`,
        country: place?.country ?? "",
        latitude,
        longitude,
        elevation:
          altitude != null && Number.isFinite(altitude)
            ? Math.max(altitude, 0)
            : Math.max(meta?.elevation ?? 0, 0),
        timezone: meta?.timezone,
        utcOffsetSeconds: meta?.utcOffsetSeconds,
      });
      if (note) setDetectNote(note);
    },
    [setLocation],
  );

  const detect = useCallback(async () => {
    setDetecting(true);
    setDetectError(null);
    setDetectNote(null);

    try {
      let coords: { latitude: number; longitude: number; altitude: number | null } | null = null;
      let sourceNote = "GPS location updated.";

      // Tier 1: Native Android LocationManager instant fix if running in APK
      const nativeLoc = getNativeLocation();

      if (typeof navigator !== "undefined" && navigator.geolocation) {
        try {
          const pos = await getBrowserPosition({
            enableHighAccuracy: true,
            timeout: 6500,
            maximumAge: 120000,
          });
          coords = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            altitude: pos.coords.altitude,
          };
        } catch (err) {
          const geoErr = err as GeolocationPositionError | undefined;
          if (geoErr?.code === 1) {
            if (nativeLoc) {
              coords = {
                latitude: nativeLoc.latitude,
                longitude: nativeLoc.longitude,
                altitude: nativeLoc.altitude ?? null,
              };
            } else {
              throw new Error(
                "Location permission was denied. Allow location in browser/app settings or search your city below.",
              );
            }
          } else {
            // Tier 2: Low-accuracy Wi-Fi / cell positioning
            try {
              const pos = await getBrowserPosition({
                enableHighAccuracy: false,
                timeout: 7000,
                maximumAge: 300000,
              });
              coords = {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                altitude: pos.coords.altitude,
              };
            } catch {
              if (nativeLoc) {
                coords = {
                  latitude: nativeLoc.latitude,
                  longitude: nativeLoc.longitude,
                  altitude: nativeLoc.altitude ?? null,
                };
              } else {
                // Tier 3: Network IP city estimate when GPS signal is unavailable
                const ipPlace = await detectLocationByIp();
                if (ipPlace) {
                  setLocation(ipPlace);
                  setDetectNote("GPS unavailable; estimated city via network IP.");
                  return;
                }
                throw new Error(
                  "Could not detect your location automatically. Please search your city below.",
                );
              }
            }
          }
        }
      } else if (nativeLoc) {
        coords = {
          latitude: nativeLoc.latitude,
          longitude: nativeLoc.longitude,
          altitude: nativeLoc.altitude ?? null,
        };
      } else {
        const ipPlace = await detectLocationByIp();
        if (ipPlace) {
          setLocation(ipPlace);
          setDetectNote("Estimated city via network IP.");
          return;
        }
        throw new Error("Location detection unavailable. Please search your city.");
      }

      if (coords) {
        await enrichAndSave(coords.latitude, coords.longitude, coords.altitude, sourceNote);
      }
    } catch (err) {
      setDetectError(err instanceof Error ? err.message : "Could not detect your location.");
    } finally {
      setDetecting(false);
    }
  }, [enrichAndSave, setLocation]);

  useEffect(() => {
    let hasSaved = false;
    try {
      const rawLoc =
        window.localStorage.getItem(LOC_KEY) ?? window.localStorage.getItem(LEGACY_LOC_KEY);
      if (rawLoc) {
        const parsed = JSON.parse(rawLoc) as SavedLocation;
        if (
          typeof parsed.latitude === "number" &&
          typeof parsed.longitude === "number" &&
          Number.isFinite(parsed.latitude) &&
          Number.isFinite(parsed.longitude)
        ) {
          hasSaved = true;
          setLocationState(parsed);
          setIsDefault(false);
          if (!parsed.timezone) {
            void fetchGeoMetadata(parsed.latitude, parsed.longitude).then((meta) => {
              if (meta.timezone) {
                const enriched = {
                  ...parsed,
                  elevation: parsed.elevation || meta.elevation,
                  timezone: meta.timezone,
                  utcOffsetSeconds: meta.utcOffsetSeconds,
                };
                setLocationState(enriched);
                try {
                  window.localStorage.setItem(LOC_KEY, JSON.stringify(enriched));
                } catch {
                  /* ignore */
                }
              }
            });
          }
        }
      }

      const rawSet =
        window.localStorage.getItem(SET_KEY) ?? window.localStorage.getItem(LEGACY_SET_KEY);
      if (rawSet) {
        const saved = JSON.parse(rawSet) as Partial<MethodSettings>;
        const merged: MethodSettings = { ...DEFAULT_SETTINGS, ...saved };
        merged.fajrAngle = Math.round(merged.fajrAngle);
        merged.ishaAngle = Math.round(merged.ishaAngle);
        setSettingsState(merged);
      }
    } catch {
      /* ignore corrupted storage */
    }

    // If no saved location yet and permission is already granted, auto-detect silently
    if (!hasSaved && typeof navigator !== "undefined" && navigator.permissions?.query) {
      void navigator.permissions
        .query({ name: "geolocation" })
        .then((res) => {
          if (res.state === "granted") {
            void detect();
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(
    () => ({
      location,
      isDefault,
      settings,
      detecting,
      detectError,
      detectNote,
      setLocation,
      setSettings,
      detect,
    }),
    [
      location,
      isDefault,
      settings,
      detecting,
      detectError,
      detectNote,
      setLocation,
      setSettings,
      detect,
    ],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationSettings(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocationSettings must be used inside LocationProvider");
  return ctx;
}
