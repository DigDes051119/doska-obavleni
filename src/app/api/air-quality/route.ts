import { NextResponse } from "next/server";
import { ok } from "@/lib/api/response";

export const dynamic = "force-dynamic";

export interface AirStation {
  uid: string;
  name: string;
  lat: number;
  lon: number;
  aqi: number;
  pm25?: number;
  source: "waqi" | "sensor.community" | "open-meteo" | "fallback";
  updatedAt?: string;
}

interface BishkekPoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  fallbackAqi: number;
}

const BISHKEK_BOUNDS = {
  south: 42.75,
  west: 74.4,
  north: 42.98,
  east: 74.78,
};

const BISHKEK_POINTS: BishkekPoint[] = [
  { id: "center", name: "Центр (бул. Эркиндик)", lat: 42.8746, lon: 74.6032, fallbackAqi: 78 },
  { id: "south-gates", name: "Южные ворота / 12 мкр", lat: 42.8185, lon: 74.6195, fallbackAqi: 44 },
  { id: "asanbay", name: "Асанбай", lat: 42.8142, lon: 74.6345, fallbackAqi: 42 },
  { id: "yntymak", name: "Парк Ынтымак", lat: 42.8256, lon: 74.5872, fallbackAqi: 46 },
  { id: "jal", name: "Джал", lat: 42.8355, lon: 74.5482, fallbackAqi: 62 },
  { id: "archa-beshik", name: "Арча-Бешик", lat: 42.8195, lon: 74.5415, fallbackAqi: 52 },
  { id: "kok-jar", name: "Кок-Жар", lat: 42.8348, lon: 74.6382, fallbackAqi: 55 },
  { id: "vostok-5", name: "Восток-5", lat: 42.8768, lon: 74.6422, fallbackAqi: 96 },
  { id: "alamedin-1", name: "Аламедин-1", lat: 42.8812, lon: 74.6565, fallbackAqi: 108 },
  { id: "tec", name: "Район ТЭЦ", lat: 42.8795, lon: 74.6695, fallbackAqi: 142 },
  { id: "osh-bazaar", name: "Ошский рынок", lat: 42.8742, lon: 74.5685, fallbackAqi: 118 },
  { id: "karagach", name: "Карагачевая роща", lat: 42.8985, lon: 74.6115, fallbackAqi: 64 },
  { id: "orto-sai", name: "7 мкр / Орто-Сай", lat: 42.8322, lon: 74.6138, fallbackAqi: 50 },
  { id: "tunguch", name: "Тунгуч", lat: 42.8518, lon: 74.6795, fallbackAqi: 84 },
  { id: "pishpek", name: "Пишпек / Политех", lat: 42.8475, lon: 74.5872, fallbackAqi: 68 },
  { id: "kyzyl-asker", name: "Кызыл-Аскер", lat: 42.8792, lon: 74.5255, fallbackAqi: 112 },
  { id: "ak-orgo", name: "Ак-Орго", lat: 42.8465, lon: 74.5135, fallbackAqi: 90 },
  { id: "ataturk", name: "Парк Ататюрка", lat: 42.8415, lon: 74.6012, fallbackAqi: 56 },
  { id: "botanic", name: "Ботанический сад", lat: 42.8482, lon: 74.6228, fallbackAqi: 60 },
  { id: "lebedinovka", name: "Лебединовка", lat: 42.8878, lon: 74.6825, fallbackAqi: 120 },
];

const FALLBACK_BISHKEK_STATIONS: AirStation[] = BISHKEK_POINTS.slice(0, 12).map((p) => ({
  uid: `fallback-${p.id}`,
  name: p.name,
  lat: p.lat,
  lon: p.lon,
  aqi: p.fallbackAqi,
  source: "fallback",
}));

const CACHE_TTL_MS = 5 * 60 * 1000;

interface AirQualityPayload {
  stations: AirStation[];
  updatedAt: string;
  sensorCount: number;
  totalCount: number;
  source: "live-hybrid" | "open-meteo" | "fallback";
}

let cachedResponse: { data: AirQualityPayload; expiresAt: number } | null = null;

function pm25ToUsAqi(pm25: number): number {
  const c = Math.floor(Math.max(0, pm25) * 10) / 10;
  if (c <= 0) return 0;
  const breakpoints = [
    { cLow: 0, cHigh: 12.0, iLow: 0, iHigh: 50 },
    { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
    { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
    { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
  ];
  for (const bp of breakpoints) {
    if (c <= bp.cHigh) {
      return Math.round(((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (c - bp.cLow) + bp.iLow);
    }
  }
  return 500;
}

function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function nearestDistrictName(lat: number, lon: number): string {
  let best = BISHKEK_POINTS[0];
  let bestDist = Infinity;
  for (const p of BISHKEK_POINTS) {
    const d = distanceKm(lat, lon, p.lat, p.lon);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best.name;
}

async function fetchWaqiStations(token: string): Promise<AirStation[]> {
  if (!token || token === "demo") return [];
  const { south, west, north, east } = BISHKEK_BOUNDS;
  const url = `https://api.waqi.info/map/bounds/?latlng=${south},${west},${north},${east}&networks=all&token=${encodeURIComponent(token)}`;
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const json = await res.json();
  if (json.status !== "ok" || !Array.isArray(json.data)) return [];

  const stations: AirStation[] = [];
  for (const item of json.data as Array<{
    uid?: number | string;
    lat?: number;
    lon?: number;
    aqi?: string | number;
    station?: { name?: string; time?: string };
  }>) {
    const aqi = Number(item.aqi);
    const lat = Number(item.lat);
    const lon = Number(item.lon);
    if (!Number.isFinite(aqi) || aqi <= 0 || !Number.isFinite(lat) || !Number.isFinite(lon)) {
      continue;
    }
    stations.push({
      uid: `waqi-${item.uid ?? `${lat.toFixed(4)}-${lon.toFixed(4)}`}`,
      name: item.station?.name?.trim() || nearestDistrictName(lat, lon),
      lat,
      lon,
      aqi: Math.round(aqi),
      source: "waqi",
      updatedAt: item.station?.time || undefined,
    });
  }
  return stations;
}

async function fetchSensorCommunityStations(): Promise<AirStation[]> {
  const { south, west, north, east } = BISHKEK_BOUNDS;
  const url = `https://data.sensor.community/airrohr/v1/filter/box=${south},${west},${north},${east}`;
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data)) return [];

  const byLocation = new Map<
    string,
    { lat: number; lon: number; pm25: number; ts: string; tsMs: number }
  >();

  for (const item of data as Array<{
    timestamp?: string;
    location?: { id?: number | string; latitude?: string | number; longitude?: string | number };
    sensordatavalues?: Array<{ value_type?: string; value?: string | number }>;
  }>) {
    const locId = item.location?.id;
    const lat = Number(item.location?.latitude);
    const lon = Number(item.location?.longitude);
    if (locId === undefined || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const p2Entry = item.sensordatavalues?.find((v) => v.value_type === "P2");
    if (!p2Entry) continue;
    const pm25 = Number(p2Entry.value);
    if (!Number.isFinite(pm25) || pm25 <= 0 || pm25 > 1000) continue;

    const ts = item.timestamp || "";
    const parsedTs = ts ? Date.parse(ts.replace(" ", "T") + "Z") : 0;
    const tsMs = Number.isFinite(parsedTs) ? parsedTs : 0;
    const key = String(locId);
    const prev = byLocation.get(key);
    if (!prev || tsMs >= prev.tsMs) {
      byLocation.set(key, {
        lat,
        lon,
        pm25,
        ts: ts ? ts.replace(" ", "T") + "Z" : "",
        tsMs,
      });
    }
  }

  const stations: AirStation[] = [];
  for (const [locId, entry] of byLocation.entries()) {
    stations.push({
      uid: `sc-${locId}`,
      name: `Датчик · ${nearestDistrictName(entry.lat, entry.lon)}`,
      lat: entry.lat,
      lon: entry.lon,
      aqi: pm25ToUsAqi(entry.pm25),
      pm25: Math.round(entry.pm25 * 10) / 10,
      source: "sensor.community",
      updatedAt: entry.ts || undefined,
    });
  }
  return stations;
}

async function fetchOpenMeteoStations(): Promise<AirStation[]> {
  const lats = BISHKEK_POINTS.map((p) => p.lat).join(",");
  const lons = BISHKEK_POINTS.map((p) => p.lon).join(",");
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=us_aqi,pm2_5`;
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];
  const raw = await res.json();
  const list: Array<{ current?: { us_aqi?: number; pm2_5?: number; time?: string } }> = Array.isArray(raw)
    ? raw
    : [raw];

  const stations: AirStation[] = [];
  for (let i = 0; i < BISHKEK_POINTS.length; i++) {
    const point = BISHKEK_POINTS[i];
    const current = list[i]?.current;
    if (!current) continue;

    const pm25Raw = Number(current.pm2_5);
    const hasPm25 = Number.isFinite(pm25Raw) && pm25Raw >= 0;
    const usAqiRaw = Number(current.us_aqi);
    const aqi =
      Number.isFinite(usAqiRaw) && usAqiRaw > 0
        ? Math.round(usAqiRaw)
        : hasPm25
          ? pm25ToUsAqi(pm25Raw)
          : 0;

    if (aqi <= 0) continue;

    stations.push({
      uid: `om-${point.id}`,
      name: point.name,
      lat: point.lat,
      lon: point.lon,
      aqi,
      pm25: hasPm25 ? Math.round(pm25Raw * 10) / 10 : undefined,
      source: "open-meteo",
      updatedAt: current.time ? `${current.time}Z` : undefined,
    });
  }
  return stations;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const forceRefresh = searchParams.get("refresh") === "1";

  if (!forceRefresh && cachedResponse && Date.now() < cachedResponse.expiresAt) {
    return NextResponse.json(cachedResponse.data, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  }

  const token = process.env.WAQI_API_TOKEN || "";

  const [waqiResult, scResult, omResult] = await Promise.allSettled([
    fetchWaqiStations(token),
    fetchSensorCommunityStations(),
    fetchOpenMeteoStations(),
  ]);

  const waqiStations = waqiResult.status === "fulfilled" ? waqiResult.value : [];
  const scStations = scResult.status === "fulfilled" ? scResult.value : [];
  const omStations = omResult.status === "fulfilled" ? omResult.value : [];

  const combined: AirStation[] = [...waqiStations];

  for (const sc of scStations) {
    const tooCloseToWaqi = waqiStations.some((w) => distanceKm(sc.lat, sc.lon, w.lat, w.lon) < 0.3);
    if (!tooCloseToWaqi) {
      combined.push(sc);
    }
  }

  const realSensors = [...combined];
  const sensorCount = realSensors.length;

  for (const om of omStations) {
    const tooCloseToSensor = realSensors.some((s) => distanceKm(om.lat, om.lon, s.lat, s.lon) < 1.2);
    if (!tooCloseToSensor) {
      combined.push(om);
    }
  }

  if (combined.length === 0) {
    const fallbackPayload: AirQualityPayload = {
      stations: FALLBACK_BISHKEK_STATIONS,
      updatedAt: new Date().toISOString(),
      sensorCount: 0,
      totalCount: FALLBACK_BISHKEK_STATIONS.length,
      source: "fallback",
    };
    return ok(fallbackPayload);
  }

  const payload: AirQualityPayload = {
    stations: combined,
    updatedAt: new Date().toISOString(),
    sensorCount,
    totalCount: combined.length,
    source: sensorCount > 0 ? "live-hybrid" : "open-meteo",
  };

  cachedResponse = {
    data: payload,
    expiresAt: Date.now() + CACHE_TTL_MS,
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: forceRefresh
      ? { "Cache-Control": "no-store" }
      : { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
  });
}
