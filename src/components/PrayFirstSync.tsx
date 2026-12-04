import { useEffect } from "react";
import { useLocationSettings } from "@/context/location";
import { isNative } from "@/lib/native";
import { syncToNative, usePrayFirst } from "@/lib/pray-first";

export function PrayFirstSync() {
  const { location, settings } = useLocationSettings();
  const { config } = usePrayFirst();

  useEffect(() => {
    if (!isNative()) return;
    const point = {
      latitude: location.latitude,
      longitude: location.longitude,
      elevation: location.elevation,
      timezone: location.timezone,
      utcOffsetSeconds: location.utcOffsetSeconds,
    };
    const sync = () => syncToNative(config, point, settings);
    sync();
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [config, location, settings]);

  return null;
}
