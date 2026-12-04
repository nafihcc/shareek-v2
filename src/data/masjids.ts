export interface Masjid {
  id: string;
  name: string;
  arabicName?: string;
  lat: number;
  lng: number;
  address?: string;
  distanceKm?: number;
  walkingMins?: number;
  bearing?: number;
  amenities: {
    womensArea?: boolean;
    wuduFacility?: boolean;
    jummahPrayer?: boolean;
    parking?: boolean;
    wheelchair?: boolean;
  };
  source: "live" | "verified";
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return parseFloat((R * c).toFixed(2));
}

export function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(phi2);
  const x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLon);
  return Math.round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360);
}

export function getBearingLabel(bearing: number): string {
  const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return directions[Math.round(bearing / 45) % 8] ?? "N";
}

export const VERIFIED_MASJIDS: Masjid[] = [
  {
    id: "masjid-al-haram",
    name: "Masjid al-Haram",
    arabicName: "المسجد الحرام",
    lat: 21.4225,
    lng: 39.8262,
    address: "Al Haram, Makkah, Saudi Arabia",
    amenities: { womensArea: true, wuduFacility: true, jummahPrayer: true, parking: true, wheelchair: true },
    source: "verified",
  },
  {
    id: "masjid-an-nabawi",
    name: "Al-Masjid an-Nabawi",
    arabicName: "المسجد النبوي",
    lat: 24.4672,
    lng: 39.6111,
    address: "Al Haram, Madinah, Saudi Arabia",
    amenities: { womensArea: true, wuduFacility: true, jummahPrayer: true, parking: true, wheelchair: true },
    source: "verified",
  },
  {
    id: "masjid-al-aqsa",
    name: "Al-Aqsa Mosque",
    arabicName: "المسجد الأقصى المبارك",
    lat: 31.7761,
    lng: 35.2358,
    address: "Old City, Jerusalem",
    amenities: { womensArea: true, wuduFacility: true, jummahPrayer: true, wheelchair: true },
    source: "verified",
  },
  {
    id: "mishkal-masjid",
    name: "Mishkal Masjid",
    arabicName: "مسجد مثقال",
    lat: 11.2462,
    lng: 75.7745,
    address: "Kuttichira, Kozhikode, Kerala",
    amenities: { wuduFacility: true, jummahPrayer: true },
    source: "verified",
  },
  {
    id: "cambridge-central-mosque",
    name: "Cambridge Central Mosque",
    arabicName: "جامع كامبريدج المركزي",
    lat: 52.1989,
    lng: 0.1444,
    address: "309-313 Mill Rd, Cambridge, United Kingdom",
    amenities: { womensArea: true, wuduFacility: true, jummahPrayer: true, parking: true, wheelchair: true },
    source: "verified",
  },
  {
    id: "sheikh-zayed-grand-mosque",
    name: "Sheikh Zayed Grand Mosque",
    arabicName: "جامع الشيخ زايد الكبير",
    lat: 24.4128,
    lng: 54.475,
    address: "Al Rawdah, Abu Dhabi, UAE",
    amenities: { womensArea: true, wuduFacility: true, jummahPrayer: true, parking: true, wheelchair: true },
    source: "verified",
  },
  {
    id: "east-london-mosque",
    name: "East London Mosque",
    arabicName: "جامع شرق لندن",
    lat: 51.5175,
    lng: -0.0658,
    address: "82-92 Whitechapel Rd, London, United Kingdom",
    amenities: { womensArea: true, wuduFacility: true, jummahPrayer: true, wheelchair: true },
    source: "verified",
  },
];

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

function parseBooleanTag(val: string | undefined): boolean | undefined {
  if (val === "yes" || val === "designated" || val === "true") return true;
  if (val === "no" || val === "false") return false;
  return undefined;
}

export async function queryOverpassNearbyMasjids(
  userLat: number,
  userLng: number,
  radiusKm = 5,
): Promise<Masjid[]> {
  const radiusMeters = Math.min(radiusKm * 1000, 25000);
  const overpassQuery = `
    [out:json][timeout:10];
    (
      node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${userLat},${userLng});
      way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${userLat},${userLng});
      relation["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMeters},${userLat},${userLng});
    );
    out center 40;
  `;

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(overpassQuery)}`,
        signal: AbortSignal.timeout(7000),
      });

      if (!response.ok) continue;
      const json = (await response.json()) as {
        elements?: Array<{
          type: string;
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };

      const masjids: Masjid[] = [];
      for (const el of json.elements ?? []) {
        const lat = el.lat ?? el.center?.lat;
        const lon = el.lon ?? el.center?.lon;
        if (lat == null || lon == null) continue;

        const tags = el.tags ?? {};
        const name = tags["name"] || tags["name:en"] || "Local Masjid";
        const arabicName = tags["name:ar"] || undefined;
        const addressParts = [
          tags["addr:street"],
          tags["addr:suburb"] || tags["addr:city"],
          tags["addr:postcode"],
        ].filter(Boolean);

        const dist = calculateDistance(userLat, userLng, lat, lon);
        const bearing = calculateBearing(userLat, userLng, lat, lon);

        masjids.push({
          id: `osm-${el.type}-${el.id}`,
          name,
          arabicName,
          lat,
          lng: lon,
          address: addressParts.length ? addressParts.join(", ") : tags["addr:full"],
          distanceKm: dist,
          walkingMins: Math.max(1, Math.round(dist * 12)),
          bearing,
          amenities: {
            womensArea: parseBooleanTag(tags["female"] ?? tags["women"]),
            wuduFacility: parseBooleanTag(tags["wudu"] ?? tags["toilets"]),
            jummahPrayer: parseBooleanTag(tags["jummah"]),
            parking: parseBooleanTag(tags["parking"]),
            wheelchair: parseBooleanTag(tags["wheelchair"]),
          },
          source: "live",
        });
      }

      masjids.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
      return masjids;
    } catch {
      /* try next mirror */
    }
  }

  throw new Error("Could not reach OpenStreetMap servers. Please check your connection.");
}
