export interface PlaceResult {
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

async function searchOpenMeteo(query: string): Promise<PlaceResult[]> {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
    query.trim(),
  )}&count=6&language=en&format=json`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) return [];
  const data = (await res.json()) as {
    results?: Array<{
      name: string;
      admin1?: string;
      admin2?: string;
      country?: string;
      latitude: number;
      longitude: number;
      elevation?: number;
      timezone?: string;
    }>;
  };
  return (data.results ?? []).map((r) => ({
    name: r.name,
    region: [r.admin2, r.admin1].filter(Boolean).join(", "),
    country: r.country ?? "",
    latitude: r.latitude,
    longitude: r.longitude,
    elevation: r.elevation ?? 0,
    timezone: r.timezone,
  }));
}

async function searchNominatim(query: string): Promise<PlaceResult[]> {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
    query.trim(),
  )}&addressdetails=1&limit=6&accept-language=en`;
  const res = await fetch(url, { signal: AbortSignal.timeout(5500) });
  if (!res.ok) return [];
  const rows = (await res.json()) as Array<{
    name?: string;
    display_name?: string;
    lat: string;
    lon: string;
    address?: {
      city?: string;
      town?: string;
      village?: string;
      suburb?: string;
      municipality?: string;
      state_district?: string;
      state?: string;
      country?: string;
    };
  }>;

  return rows
    .map((r) => {
      const addr = r.address ?? {};
      const name =
        r.name ||
        addr.town ||
        addr.village ||
        addr.city ||
        addr.suburb ||
        addr.municipality ||
        r.display_name?.split(",")[0]?.trim() ||
        "";
      const region = [addr.state_district, addr.state]
        .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i && v !== name)
        .join(", ");
      const latitude = Number(r.lat);
      const longitude = Number(r.lon);
      if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
      return {
        name,
        region,
        country: addr.country ?? "",
        latitude,
        longitude,
        elevation: 0,
      } satisfies PlaceResult;
    })
    .filter((x): x is PlaceResult => x !== null);
}

/**
 * Searches Open-Meteo + OpenStreetMap Nominatim in parallel so both major cities
 * and small local towns/villages resolve accurately.
 */
export async function searchPlaces(query: string): Promise<PlaceResult[]> {
  if (!query.trim()) return [];
  const [omRes, nomRes] = await Promise.allSettled([
    searchOpenMeteo(query),
    searchNominatim(query),
  ]);

  const om = omRes.status === "fulfilled" ? omRes.value : [];
  const nom = nomRes.status === "fulfilled" ? nomRes.value : [];

  const merged: PlaceResult[] = [...om];
  for (const item of nom) {
    const duplicate = merged.some(
      (m) =>
        Math.abs(m.latitude - item.latitude) < 0.03 &&
        Math.abs(m.longitude - item.longitude) < 0.03,
    );
    if (!duplicate) merged.push(item);
  }

  if (merged.length === 0 && omRes.status === "rejected" && nomRes.status === "rejected") {
    throw new Error("Place search failed");
  }
  return merged.slice(0, 10);
}

export async function fetchGeoMetadata(
  latitude: number,
  longitude: number,
): Promise<{ elevation: number; timezone?: string; utcOffsetSeconds?: number }> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&timezone=auto&forecast_days=1`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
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

function cleanPlaceLabel(raw: string): string {
  return raw
    .replace(/\s+(Municipality|Municipal Corporation|Corporation|Grama Panchayat|Panchayat|Township)$/i, "")
    .trim();
}

/**
 * Reverse geocodes coordinates using BigDataCloud's client endpoint (extracting
 * the finest local administrative level such as town/municipality/panchayat)
 * with OpenStreetMap Nominatim as fallback.
 */
export async function reverseGeocode(
  latitude: number,
  longitude: number,
): Promise<{ name: string; region: string; country: string } | null> {
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const data = (await res.json()) as {
        city?: string;
        locality?: string;
        principalSubdivision?: string;
        countryName?: string;
        localityInfo?: {
          administrative?: Array<{
            name?: string;
            order?: number;
            adminLevel?: number;
          }>;
        };
      };

      const admins = (data.localityInfo?.administrative ?? [])
        .filter((a) => a.name && (a.adminLevel ?? 0) >= 7)
        .sort((a, b) => (b.adminLevel ?? 0) - (a.adminLevel ?? 0) || (b.order ?? 0) - (a.order ?? 0));

      const specific = admins[0]?.name ? cleanPlaceLabel(admins[0].name) : "";
      const fallbackName = data.locality || data.city || "";
      const name = specific || fallbackName;
      const district = data.city && data.city !== name ? data.city : "";
      const region = [district, data.principalSubdivision]
        .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i && v !== name)
        .join(", ");

      if (name) {
        return {
          name,
          region,
          country: data.countryName ?? "",
        };
      }
    }
  } catch {
    /* fallback to Nominatim */
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&zoom=14&accept-language=en`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const data = (await res.json()) as {
        address?: {
          town?: string;
          village?: string;
          suburb?: string;
          city_district?: string;
          city?: string;
          municipality?: string;
          county?: string;
          state_district?: string;
          state?: string;
          country?: string;
        };
      };
      const addr = data.address;
      if (addr) {
        const name =
          addr.town ||
          addr.village ||
          addr.suburb ||
          addr.city_district ||
          addr.city ||
          addr.municipality ||
          addr.county;
        const region = [addr.state_district, addr.state]
          .filter((v, i, arr) => Boolean(v) && arr.indexOf(v) === i && v !== name)
          .join(", ");
        if (name) {
          return {
            name,
            region,
            country: addr.country ?? "",
          };
        }
      }
    }
  } catch {
    /* ignore */
  }

  return null;
}
