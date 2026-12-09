import { ok } from "@/lib/api/response";

export interface AirStation {
  uid: number;
  name: string;
  lat: number;
  lon: number;
  aqi: number;
}

const FALLBACK_BISHKEK_STATIONS: AirStation[] = [
  { uid: 1, name: "Центр (Посольство США)", lat: 42.8746, lon: 74.5698, aqi: 68 },
  { uid: 2, name: "Южные ворота / 12 мкр", lat: 42.8185, lon: 74.6195, aqi: 54 },
  { uid: 3, name: "Восток-5", lat: 42.8768, lon: 74.6422, aqi: 82 },
  { uid: 4, name: "Джал / Юго-Запад", lat: 42.8355, lon: 74.5482, aqi: 61 },
  { uid: 5, name: "Парк Ынтымак", lat: 42.8256, lon: 74.5872, aqi: 46 },
];

export async function GET() {
  const token = process.env.WAQI_API_TOKEN || "demo";

  try {
    const res = await fetch(
      `https://api.waqi.info/map/bounds/?latlng=42.80,74.48,42.94,74.70&token=${token}`,
      { next: { revalidate: 300 } }
    );

    if (res.ok) {
      const json = await res.json();
      if (json.status === "ok" && Array.isArray(json.data) && json.data.length > 0) {
        const stations: AirStation[] = json.data
          .filter((s: { aqi?: string }) => s.aqi && s.aqi !== "-")
          .map(
            (s: {
              uid: number;
              lat: number;
              lon: number;
              aqi: string;
              station?: { name?: string };
            }) => ({
              uid: s.uid,
              name: s.station?.name || "Станция Бишкек",
              lat: s.lat,
              lon: s.lon,
              aqi: Number(s.aqi) || 0,
            })
          );

        if (stations.length > 0) {
          return ok({ stations, source: "waqi" });
        }
      }
    }
  } catch {
    // Fallback below
  }

  return ok({ stations: FALLBACK_BISHKEK_STATIONS, source: "fallback" });
}
