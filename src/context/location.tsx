import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_SETTINGS, type MethodSettings } from "@/lib/prayer-times";
import { fetchGeoMetadata, reverseGeocode } from "@/lib/geo";
import { getNativeLocation, nativeRequestFreshLocation } from "@/lib/native";

export interface SavedLocation {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation: number;
  timezone?: string;
  utcOffsetSeconds?: number;
  accuracyMeters?: number;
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

/**
 * Watches browser geolocation up to 14s to get an initial fix quickly and refine
 * it until GPS accuracy is <= 80m (never falling back to inaccurate IP cities).
 */
function acquireAccuratePosition(): Promise<{
  latitude: number;
  longitude: number;
  altitude: number | null;
  accuracy: number;
}> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Geolocation unavailable"));
      return;
    }

    let best: GeolocationPosition | null = null;
    let settled = false;

    const finish = (pos: GeolocationPosition | null, err?: GeolocationPositionError) => {
      if (settled) return;
      settled = true;
      navigator.geolocation.clearWatch(watchId);
      clearTimeout(timer);
      if (pos) {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          altitude: pos.coords.altitude,
          accuracy: pos.coords.accuracy,
        });
      } else {
        reject(err ?? new Error("Could not read GPS location"));
      }
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!best || pos.coords.accuracy < best.coords.accuracy) {
          best = pos;
        }
        // Accept immediately once GPS/Wi-Fi lock is within 120 metres
        if (pos.coords.accuracy <= 120) {
          finish(pos);
        }
      },
      (err) => {
        if (err.code === 1) {
          // Permission denied — fail immediately
          finish(null, err);
        } else if (best) {
          finish(best);
        }
      },
      { enableHighAccuracy: true, timeout: 14000, maximumAge: 0 },
    );

    const timer = setTimeout(() => {
      if (best) {
        finish(best);
      } else {
        // One last attempt with low-accuracy Wi-Fi/cell before giving up
        navigator.geolocation.getCurrentPosition(
          (pos) => finish(pos),
          (err) => finish(null, err),
          { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 },
        );
      }
    }, 11000);
  });
}

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocationState] = useState<SavedLocation>(FALLBACK);
  const [isDefault, setIsDefault] = useState(true);
  const [settings, setSettingsState] = useState<MethodSettings>(DEFAULT_SETTINGS);
  const [detecting, setDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);
  const [detectNote, setDetectNote] = useState<string | null>(null);
  const detectSeq = useRef(0);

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
    async (
      latitude: number,
      longitude: number,
      altitude: number | null,
      accuracy?: number,
      seq?: number,
    ) => {
      const initialElev = altitude != null && Number.isFinite(altitude) ? Math.max(altitude, 0) : 0;
      setLocation({
        name: "Locating town…",
        region: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        country: "",
        latitude,
        longitude,
        elevation: initialElev,
        accuracyMeters: accuracy ? Math.round(accuracy) : undefined,
      });

      const [placeRes, metaRes] = await Promise.allSettled([
        reverseGeocode(latitude, longitude),
        fetchGeoMetadata(latitude, longitude),
      ]);

      // Ignore if a newer location pick occurred while geocoding was in flight
      if (seq !== undefined && seq !== detectSeq.current) return;

      const place = placeRes.status === "fulfilled" ? placeRes.value : null;
      const meta = metaRes.status === "fulfilled" ? metaRes.value : null;

      setLocation({
        name: place?.name ?? "Current location",
        region: place?.region ?? `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        country: place?.country ?? "",
        latitude,
        longitude,
        elevation:
          altitude != null && Number.isFinite(altitude)
            ? Math.max(altitude, 0)
            : Math.max(meta?.elevation ?? 0, 0),
        timezone: meta?.timezone,
        utcOffsetSeconds: meta?.utcOffsetSeconds,
        accuracyMeters: accuracy ? Math.round(accuracy) : undefined,
      });
      setDetectNote(
        accuracy
          ? `GPS fixed within ±${Math.round(accuracy)} m.`
          : "Location updated from device GPS.",
      );
    },
    [setLocation],
  );

  const detect = useCallback(async () => {
    const mySeq = ++detectSeq.current;
    setDetecting(true);
    setDetectError(null);
    setDetectNote(null);

    // Ask Android native bridge to warm up a fresh GPS/Network reading in parallel
    nativeRequestFreshLocation();

    try {
      try {
        const coords = await acquireAccuratePosition();
        if (mySeq !== detectSeq.current) return;
        await enrichAndSave(
          coords.latitude,
          coords.longitude,
          coords.altitude,
          coords.accuracy,
          mySeq,
        );
        return;
      } catch (err) {
        if (mySeq !== detectSeq.current) return;
        const geoErr = err as GeolocationPositionError | Error | undefined;
        const isDenied =
          typeof geoErr === "object" &&
          geoErr !== null &&
          "code" in geoErr &&
          (geoErr as GeolocationPositionError).code === 1;

        if (isDenied) {
          throw new Error(
            "Location permission was denied. Enable location access or search your exact town below.",
          );
        }

        // Fallback to fresh Android native LocationManager fix (only if reasonably accurate)
        const nativeLoc = getNativeLocation();
        if (nativeLoc && (!nativeLoc.accuracy || nativeLoc.accuracy <= 2000)) {
          await enrichAndSave(
            nativeLoc.latitude,
            nativeLoc.longitude,
            nativeLoc.altitude ?? null,
            nativeLoc.accuracy ?? undefined,
            mySeq,
          );
          return;
        }

        throw new Error(
          "Could not get an accurate GPS fix indoors. Please search your town name below — it takes 2 seconds.",
        );
      }
    } catch (err) {
      if (mySeq === detectSeq.current) {
        setDetectError(err instanceof Error ? err.message : "Could not detect your location.");
      }
    } finally {
      if (mySeq === detectSeq.current) {
        setDetecting(false);
      }
    }
  }, [enrichAndSave]);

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
