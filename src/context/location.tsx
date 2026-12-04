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
import { fetchGeoMetadata, reverseGeocode } from "@/lib/geo";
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

  useEffect(() => {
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
          setLocationState(parsed);
          setIsDefault(false);
          // Backfill timezone metadata once if missing from older saved location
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
  }, []);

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
    async (latitude: number, longitude: number, altitude: number | null) => {
      const initialElev = altitude != null && Number.isFinite(altitude) ? Math.max(altitude, 0) : 0;
      // Update coordinates immediately so UI responds without waiting for network
      setLocation({
        name: "Current location",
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
    },
    [setLocation],
  );

  const detect = useCallback(async () => {
    setDetecting(true);
    setDetectError(null);

    try {
      let coords: { latitude: number; longitude: number; altitude: number | null } | null = null;

      if (typeof navigator !== "undefined" && navigator.geolocation) {
        try {
          const pos = await getBrowserPosition({
            enableHighAccuracy: true,
            timeout: 7000,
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
            // Permission denied — try native bridge only if OS actually granted it
            const nativeLoc = getNativeLocation();
            if (nativeLoc) {
              coords = {
                latitude: nativeLoc.latitude,
                longitude: nativeLoc.longitude,
                altitude: nativeLoc.altitude ?? null,
              };
            } else {
              throw new Error(
                "Location permission was denied. Enable it in settings or search for your city below.",
              );
            }
          } else {
            // Fallback to low-accuracy network/Wi-Fi location
            try {
              const pos = await getBrowserPosition({
                enableHighAccuracy: false,
                timeout: 8000,
                maximumAge: 300000,
              });
              coords = {
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                altitude: pos.coords.altitude,
              };
            } catch {
              const nativeLoc = getNativeLocation();
              if (nativeLoc) {
                coords = {
                  latitude: nativeLoc.latitude,
                  longitude: nativeLoc.longitude,
                  altitude: nativeLoc.altitude ?? null,
                };
              } else {
                throw new Error(
                  "Could not read GPS signal. Try moving near a window or search for your city below.",
                );
              }
            }
          }
        }
      } else {
        const nativeLoc = getNativeLocation();
        if (nativeLoc) {
          coords = {
            latitude: nativeLoc.latitude,
            longitude: nativeLoc.longitude,
            altitude: nativeLoc.altitude ?? null,
          };
        } else {
          throw new Error("This browser cannot access your location. Please search your city.");
        }
      }

      if (coords) {
        await enrichAndSave(coords.latitude, coords.longitude, coords.altitude);
      }
    } catch (err) {
      setDetectError(err instanceof Error ? err.message : "Could not detect your location.");
    } finally {
      setDetecting(false);
    }
  }, [enrichAndSave]);

  const value = useMemo(
    () => ({
      location,
      isDefault,
      settings,
      detecting,
      detectError,
      setLocation,
      setSettings,
      detect,
    }),
    [location, isDefault, settings, detecting, detectError, setLocation, setSettings, detect],
  );

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useLocationSettings(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocationSettings must be used inside LocationProvider");
  return ctx;
}
