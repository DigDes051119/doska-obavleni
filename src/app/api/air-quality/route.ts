import { ok } from "@/lib/api/response";

export interface AirStation {
  uid: number;
  name: string;
  lat: number;
  lon: number;
  aqi: number;
}

const FALLBACK_BISHKEK_STATIONS: AirStation[] = [
  { uid: 1, name: "Центр (бул. Эркиндик)", lat: 42.8746, lon: 74.6032, aqi: 78 },
  { uid: 2, name: "Южные ворота / 12 мкр", lat: 42.8185, lon: 74.6195, aqi: 44 },
  { uid: 3, name: "Асанбай", lat: 42.8142, lon: 74.6345, aqi: 42 },
  { uid: 4, name: "Парк Ынтымак", lat: 42.8256, lon: 74.5872, aqi: 46 },
  { uid: 5, name: "Джал", lat: 42.8355, lon: 74.5482, aqi: 62 },
  { uid: 6, name: "Арча-Бешик", lat: 42.8195, lon: 74.5415, aqi: 52 },
  { uid: 7, name: "Кок-Жар", lat: 42.8348, lon: 74.6382, aqi: 55 },
  { uid: 8, name: "Восток-5", lat: 42.8768, lon: 74.6422, aqi: 96 },
  { uid: 9, name: "Аламедин-1", lat: 42.8812, lon: 74.6565, aqi: 108 },
  { uid: 10, name: "Район ТЭЦ", lat: 42.8795, lon: 74.6695, aqi: 142 },
  { uid: 11, name: "Ошский рынок", lat: 42.8742, lon: 74.5685, aqi: 118 },
  { uid: 12, name: "Карагачевая роща", lat: 42.8985, lon: 74.6115, aqi: 64 },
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

        if (stations.length >= 6) {
          return ok({ stations, source: "waqi" });
        }
      }
    }
  } catch {
    // Fallback below
  }

  return ok({ stations: FALLBACK_BISHKEK_STATIONS, source: "fallback" });
}
