export interface PlaceResult {
  name: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation: number;
  timezone?: string;
  utcOffsetSeconds?: number;
}

export const QUICK_CITIES: PlaceResult[] = [
  {
    name: "Kozhikode",
    region: "Kerala",
    country: "India",
    latitude: 11.2588,
    longitude: 75.7804,
    elevation: 12,
    timezone: "Asia/Kolkata",
    utcOffsetSeconds: 19800,
  },
  {
    name: "Malappuram",
    region: "Kerala",
    country: "India",
    latitude: 11.051,
    longitude: 76.0711,
    elevation: 48,
    timezone: "Asia/Kolkata",
    utcOffsetSeconds: 19800,
  },
  {
    name: "Kochi",
    region: "Kerala",
    country: "India",
    latitude: 9.9312,
    longitude: 76.2673,
    elevation: 4,
    timezone: "Asia/Kolkata",
    utcOffsetSeconds: 19800,
  },
  {
    name: "Makkah",
    region: "Makkah",
    country: "Saudi Arabia",
    latitude: 21.4225,
    longitude: 39.8262,
    elevation: 277,
    timezone: "Asia/Riyadh",
    utcOffsetSeconds: 10800,
  },
  {
    name: "Madinah",
    region: "Al Madinah",
    country: "Saudi Arabia",
    latitude: 24.4672,
    longitude: 39.6111,
    elevation: 608,
    timezone: "Asia/Riyadh",
    utcOffsetSeconds: 10800,
  },
  {
    name: "Dubai",
    region: "Dubai",
    country: "United Arab Emirates",
    latitude: 25.2048,
    longitude: 55.2708,
    elevation: 5,
    timezone: "Asia/Dubai",
    utcOffsetSeconds: 14400,
  },
  {
    name: "London",
    region: "England",
    country: "United Kingdom",
    latitude: 51.5074,
    longitude: -0.1278,
    elevation: 11,
    timezone: "Europe/London",
    utcOffsetSeconds: 0,
  },
];

export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  if (!query.trim()) return [];
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    query.trim(),
  )}&count=8&language=en&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error("Place search failed");
  const data = (await res.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      country?: string;
      latitude: number;
      longitude: number;
      elevation?: number;
      timezone?: string;
    }>;
  };
  return (data.results ?? []).map((r) => ({
    name: r.name,
    region: r.admin1 ?? "",
    country: r.country ?? "",
    latitude: r.latitude,
    longitude: r.longitude,
    elevation: r.elevation ?? 0,
    timezone: r.timezone,
  }));
}

export async function fetchGeoMetadata(
  latitude: number,
  longitude: number,
): Promise<{ elevation: number; timezone?: string; utcOffsetSeconds?: number }> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&timezone=auto&forecast_days=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = (await res.json()) as {
        elevation?: number;
        timezone?: string;
        utc_offset_seconds?: number;
      };
      return {
        elevation: Math.max(data.elevation ?? 0, 0),
        timezone: data.timezone,
        utcOffsetSeconds: data.utc_offset_seconds,
      };
    }
  } catch {
    /* fallback below */
  }

  try {
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${latitude}&longitude=${longitude}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = (await res.json()) as { elevation?: number[] };
      return { elevation: Math.max(data.elevation?.[0] ?? 0, 0) };
    }
  } catch {
    /* offline fallback */
  }

  return { elevation: 0 };
}

export async function fetchElevation(latitude: number, longitude: number): Promise<number> {
  const meta = await fetchGeoMetadata(latitude, longitude);
  return meta.elevation;
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<{ name: string; region: string; country: string } | null> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
      };
      const name = data.city || data.locality;
      if (name) {
        return {
          name,
          region: data.principalSubdivision ?? "",
          country: data.countryName ?? "",
        };
      }
    }
  } catch {
    /* try Nominatim fallback */
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=10&accept-language=en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const data = (await res.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          suburb?: string;
          state?: string;
          country?: string;
        };
      };
      const addr = data.address;
      const name = addr?.city || addr?.town || addr?.village || addr?.suburb;
      if (name) {
        return {
          name,
          region: addr?.state ?? "",
          country: addr?.country ?? "",
        };
      }
    }
  } catch {
    /* ignore */
  }

  return null;
}

/**
 * Network IP geolocation fallback when GPS hardware times out or is unavailable.
 */
export async function detectLocationByIp(): Promise<PlaceResult | null> {
  try {
    const res = await fetch("https://ipwho.is/", { signal: AbortSignal.timeout(4500) });
    if (res.ok) {
      const d = (await res.json()) as {
        success?: boolean;
        city?: string;
        region?: string;
        country?: string;
        latitude?: number;
        longitude?: number;
        timezone?: { id?: string; offset?: number };
      };
      if (d.success !== false && typeof d.latitude === "number" && typeof d.longitude === "number") {
        const meta = await fetchGeoMetadata(d.latitude, d.longitude);
        return {
          name: d.city || "Estimated Location",
          region: d.region || "",
          country: d.country || "",
          latitude: d.latitude,
          longitude: d.longitude,
          elevation: meta.elevation,
          timezone: meta.timezone || d.timezone?.id,
          utcOffsetSeconds: meta.utcOffsetSeconds ?? d.timezone?.offset,
        };
      }
    }
  } catch {
    /* ignore */
  }
  return null;
}
