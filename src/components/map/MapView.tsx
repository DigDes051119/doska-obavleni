"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wind, Trees, Baby, Coffee, LocateFixed, RefreshCw, X } from "lucide-react";
import type { AirStation } from "@/app/api/air-quality/route";
import "leaflet/dist/leaflet.css";

type MapFilter = "air" | "parks" | "playgrounds" | "amenities";

interface MapSpot {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lon: number;
  aqi?: number;
  pm25?: number;
  sourceLabel?: string;
  updatedAt?: string;
  tags?: string[];
  polygon?: [number, number][];
}

const BISHKEK_PARKS: MapSpot[] = [
  {
    id: "park-1",
    name: "Парк Ынтымак",
    subtitle: "Ровные асфальтированные аллеи, свежий воздух с гор",
    lat: 42.8256,
    lon: 74.5872,
    tags: ["Для колясок", "Чистый воздух", "Есть туалет"],
    polygon: [
      [42.8275, 74.5842],
      [42.8275, 74.5902],
      [42.8235, 74.5902],
      [42.8235, 74.5842],
    ],
  },
  {
    id: "park-2",
    name: "Парк им. Ататюрка",
    subtitle: "Большая зелёная зона с густой тенью деревьев",
    lat: 42.8384,
    lon: 74.5968,
    tags: ["Много тени", "Для колясок"],
    polygon: [
      [42.8415, 74.5925],
      [42.8415, 74.6012],
      [42.8352, 74.6012],
      [42.8352, 74.5925],
    ],
  },
  {
    id: "park-3",
    name: "Дубовый парк и бул. Эркиндик",
    subtitle: "Тихий центр, многолетние дубы и удобные дорожки",
    lat: 42.8768,
    lon: 74.6062,
    tags: ["Для колясок", "Много тени", "Кофейни рядом"],
    polygon: [
      [42.8788, 74.6032],
      [42.8788, 74.6092],
      [42.8748, 74.6092],
      [42.8748, 74.6032],
    ],
  },
  {
    id: "park-4",
    name: "Парк Победы (Южные ворота)",
    subtitle: "Просторная зона для семейных прогулок",
    lat: 42.8214,
    lon: 74.6041,
    tags: ["Чистый воздух", "Для колясок"],
    polygon: [
      [42.8235, 74.6008],
      [42.8235, 74.6075],
      [42.8192, 74.6075],
      [42.8192, 74.6008],
    ],
  },
  {
    id: "park-5",
    name: "Ботанический сад",
    subtitle: "Уютные тихие тропинки вдали от трасс",
    lat: 42.8529,
    lon: 74.6327,
    tags: ["Много тени", "Тихо"],
    polygon: [
      [42.8555, 74.6285],
      [42.8555, 74.6368],
      [42.8502, 74.6368],
      [42.8502, 74.6285],
    ],
  },
  {
    id: "park-6",
    name: "Карагачевая роща",
    subtitle: "Большой лесной массив в северной части города",
    lat: 42.8985,
    lon: 74.6115,
    tags: ["Много тени", "Природа"],
    polygon: [
      [42.9025, 74.6065],
      [42.9025, 74.6165],
      [42.8945, 74.6165],
      [42.8945, 74.6065],
    ],
  },
];

const STROLLER_ROUTES: [number, number][][] = [
  [
    [42.8265, 74.5855],
    [42.8245, 74.5885],
    [42.8225, 74.5965],
    [42.8214, 74.6041],
  ],
  [
    [42.8785, 74.6052],
    [42.8745, 74.6052],
    [42.8685, 74.6052],
  ],
];

const BISHKEK_PLAYGROUNDS: MapSpot[] = [
  {
    id: "pg-1",
    name: "Детская площадка Ынтымак-2",
    subtitle: "Современные горки, качели и безопасное покрытие",
    lat: 42.8235,
    lon: 74.5845,
    tags: ["0–6 лет", "Мягкое покрытие"],
  },
  {
    id: "pg-2",
    name: "Игровая зона в Аламедин-1",
    subtitle: "Закрытый двор с качелями для малышей",
    lat: 42.8792,
    lon: 74.6512,
    tags: ["Закрытый двор"],
  },
  {
    id: "pg-3",
    name: "Площадка у Филармонии",
    subtitle: "Центр города, удобный заезд с коляской",
    lat: 42.8758,
    lon: 74.5882,
    tags: ["Для колясок"],
  },
  {
    id: "pg-4",
    name: "Семейная зона в Джале",
    subtitle: "Детский городок и спортивная площадка",
    lat: 42.8362,
    lon: 74.5505,
    tags: ["3–10 лет"],
  },
  {
    id: "pg-5",
    name: "Детский городок в Асанбае",
    subtitle: "Свежий воздух и просторная площадка",
    lat: 42.8148,
    lon: 74.6335,
    tags: ["Чистый воздух", "0–8 лет"],
  },
];

const BISHKEK_AMENITIES: MapSpot[] = [
  {
    id: "am-1",
    name: "Комната матери и ребёнка (Asia Mall)",
    subtitle: "Пеленальный столик, кресло для кормления и тёплая вода",
    lat: 42.8562,
    lon: 74.5852,
    tags: ["Пеленальная", "Чистый туалет"],
  },
  {
    id: "am-2",
    name: "Комната матери и ребёнка (Bishkek Park)",
    subtitle: "Удобный заезд с коляской на 3 этаже",
    lat: 42.8752,
    lon: 74.5908,
    tags: ["Пеленальная", "Лифт"],
  },
  {
    id: "am-3",
    name: "Семейная кофейня с детской зоной (Эркиндик)",
    subtitle: "Игрушки, детские стульчики и спокойная атмосфера",
    lat: 42.8712,
    lon: 74.6058,
    tags: ["Детский уголок", "Кофе"],
  },
  {
    id: "am-4",
    name: "Пеленальная и кафе (Томми Молл)",
    subtitle: "Чистая семейная комната и игровая зона",
    lat: 42.8242,
    lon: 74.6225,
    tags: ["Пеленальная", "Юг"],
  },
];

function getAqiColor(aqi: number) {
  if (aqi <= 50) return { bg: "#16a34a", label: "Чистый воздух — отлично для прогулки" };
  if (aqi <= 100) return { bg: "#eab308", label: "Умеренно — можно гулять с ребёнком" };
  if (aqi <= 150) return { bg: "#f97316", label: "Повышенный — лучше сократить прогулку" };
  return { bg: "#ef4444", label: "Смог — лучше остаться дома" };
}

export function MapView() {
  const [filter, setFilter] = useState<MapFilter>("air");
  const [airStations, setAirStations] = useState<AirStation[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedSpot, setSelectedSpot] = useState<MapSpot | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const markersLayerRef = useRef<import("leaflet").LayerGroup | null>(null);

  const loadAirQuality = useCallback(async (forceRefresh = false) => {
    setIsRefreshing(true);
    try {
      const r = await fetch(
        forceRefresh ? "/api/air-quality?refresh=1" : "/api/air-quality",
        { cache: "no-store" }
      );
      if (!r.ok) return;
      const json = await r.json();
      if (Array.isArray(json.stations)) {
        setAirStations(json.stations);
      }
      if (typeof json.updatedAt === "string") {
        setLastUpdated(json.updatedAt);
      }
    } catch {
      // keep previous stations on transient network failure
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAirQuality(false);
    const intervalId = setInterval(() => {
      void loadAirQuality(false);
    }, 5 * 60 * 1000);
    return () => clearInterval(intervalId);
  }, [loadAirQuality]);

  const walkBanner = useMemo(() => {
    if (airStations.length === 0) return null;
    const cleanest = [...airStations].sort((a, b) => a.aqi - b.aqi)[0];
    if (!cleanest) return null;
    const timeSuffix = lastUpdated
      ? (() => {
          const dt = new Date(lastUpdated);
          if (Number.isNaN(dt.getTime())) return "";
          const hh = String(dt.getHours()).padStart(2, "0");
          const mm = String(dt.getMinutes()).padStart(2, "0");
          return ` · Обновлено ${hh}:${mm}`;
        })()
      : "";
    if (cleanest.aqi <= 55) {
      return `Чище всего: ${cleanest.name} (AQI ${cleanest.aqi})${timeSuffix}`;
    }
    return `Лучший воздух: ${cleanest.name} (AQI ${cleanest.aqi})${timeSuffix}`;
  }, [airStations, lastUpdated]);

  useEffect(() => {
    let mounted = true;
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      if (!mounted || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [42.855, 74.598],
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
      }).addTo(map);

      const layer = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
      markersLayerRef.current = layer;
    });

    return () => {
      mounted = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    import("leaflet").then((L) => {
      layer.clearLayers();
      setSelectedSpot(null);

      let spots: MapSpot[] = [];
      if (filter === "air") {
        spots = airStations.map((s) => {
          const sourceLabel =
            s.source === "waqi" || s.source === "sensor.community"
              ? "Уличный датчик"
              : s.source === "open-meteo"
                ? "Метеомодель"
                : "Резервные данные";
          const tags = [sourceLabel];
          if (typeof s.pm25 === "number") {
            tags.push(`PM2.5: ${s.pm25} мкг/м³`);
          }
          return {
            id: `air-${s.uid}`,
            name: s.name,
            subtitle: getAqiColor(s.aqi).label,
            lat: s.lat,
            lon: s.lon,
            aqi: s.aqi,
            pm25: s.pm25,
            sourceLabel,
            updatedAt: s.updatedAt,
            tags,
          };
        });
      } else if (filter === "parks") {
        spots = BISHKEK_PARKS;
        // Draw stroller-friendly routes
        STROLLER_ROUTES.forEach((route) => {
          L.polyline(route, {
            color: "#007de4",
            weight: 3.5,
            dashArray: "6 6",
            opacity: 0.75,
          }).addTo(layer);
        });
      } else if (filter === "playgrounds") {
        spots = BISHKEK_PLAYGROUNDS;
      } else {
        spots = BISHKEK_AMENITIES;
      }

      spots.forEach((spot) => {
        let html = "";

        if (filter === "air" && spot.aqi !== undefined) {
          const { bg } = getAqiColor(spot.aqi);
          const zone = L.circle([spot.lat, spot.lon], {
            radius: 850,
            color: bg,
            fillColor: bg,
            fillOpacity: 0.22,
            weight: 1.5,
            opacity: 0.45,
          });
          zone.on("click", () => {
            setSelectedSpot(spot);
            mapInstanceRef.current?.panTo([spot.lat, spot.lon], { animate: true });
          });
          zone.addTo(layer);

          html = `<div style="display:inline-block;width:max-content;background:${bg};color:#fff;font-weight:600;font-size:12px;padding:5px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,0.18);border:2px solid #fff;white-space:nowrap;">AQI ${spot.aqi}</div>`;
        } else if (filter === "parks") {
          if (spot.polygon) {
            const poly = L.polygon(spot.polygon, {
              color: "#16a34a",
              fillColor: "#16a34a",
              fillOpacity: 0.25,
              weight: 2,
            });
            poly.on("click", () => {
              setSelectedSpot(spot);
              mapInstanceRef.current?.panTo([spot.lat, spot.lon], { animate: true });
            });
            poly.addTo(layer);
          }
          html = `<div style="display:inline-block;width:max-content;background:#16a34a;color:#fff;font-weight:500;font-size:11px;padding:5px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,0.18);border:2px solid #fff;white-space:nowrap;">🌳 ${spot.name.split(" ")[0]}</div>`;
        } else if (filter === "playgrounds") {
          html = `<div style="display:inline-block;width:max-content;background:#007de4;color:#fff;font-weight:500;font-size:11px;padding:5px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,0.18);border:2px solid #fff;white-space:nowrap;">🛝 Площадка</div>`;
        } else {
          html = `<div style="display:inline-block;width:max-content;background:#7c3aed;color:#fff;font-weight:500;font-size:11px;padding:5px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,0.18);border:2px solid #fff;white-space:nowrap;">🍼 Удобство</div>`;
        }

        const icon = L.divIcon({
          html,
          className: "kido-map-pin",
          iconSize: undefined,
          iconAnchor: [35, 14],
        });

        const marker = L.marker([spot.lat, spot.lon], { icon });
        marker.on("click", () => {
          setSelectedSpot(spot);
          mapInstanceRef.current?.panTo([spot.lat, spot.lon], { animate: true });
        });
        marker.addTo(layer);
      });
    });
  }, [filter, airStations]);

  function handleLocateMe() {
    if (!navigator.geolocation || !mapInstanceRef.current) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      const { latitude, longitude } = pos.coords;
      mapInstanceRef.current?.setView([latitude, longitude], 14, { animate: true });
      import("leaflet").then((L) => {
        if (!markersLayerRef.current) return;
        L.circleMarker([latitude, longitude], {
          radius: 8,
          color: "#ffffff",
          weight: 3,
          fillColor: "#007de4",
          fillOpacity: 1,
        }).addTo(markersLayerRef.current);
      });
    });
  }

  const tabs: { id: MapFilter; label: string; icon: typeof Wind }[] = [
    { id: "air", label: "Воздух", icon: Wind },
    { id: "parks", label: "Парки", icon: Trees },
    { id: "playgrounds", label: "Площадки", icon: Baby },
    { id: "amenities", label: "Мамам", icon: Coffee },
  ];

  return (
    <div className="relative h-dvh md:h-[calc(100dvh-80px)] w-full overflow-hidden bg-[#e9f0fb]">
      {/* Top Floating Filter Pills + Walkability Banner */}
      <header className="fixed top-0 md:top-[96px] left-1/2 -translate-x-1/2 w-full max-w-[430px] md:max-w-[560px] z-30 px-[19px] pt-[19px] md:pt-0 space-y-[8px] md:space-y-[10px]">
        <div className="h-[45px] md:h-[52px] bg-white rounded-full p-[4px] md:p-[5px] flex items-center relative shadow-[0_4px_18px_rgba(0,30,80,0.08)]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative flex-1 h-full rounded-full text-[14px] font-medium flex items-center justify-center gap-[4px] transition-colors z-10 ${
                  isActive ? "text-[#007de4]" : "text-[#323232]"
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="map-filter-pill"
                    transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 bg-[#deeaff] rounded-full -z-10"
                  />
                )}
                <Icon className="size-[16px] shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {walkBanner && (
          <div className="bg-white/90 backdrop-blur-md rounded-full px-[14px] py-[6px] md:px-[18px] md:py-[8px] text-[13px] font-medium text-[#323232] text-center shadow-[0_2px_10px_rgba(0,30,80,0.06)] truncate">
            {walkBanner}
          </div>
        )}
      </header>

      {/* Full-screen Map */}
      <div ref={mapContainerRef} className="w-full h-full z-10" />

      {/* Refresh Air Quality Button */}
      {filter === "air" && (
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => void loadAirQuality(true)}
          disabled={isRefreshing}
          aria-label="Обновить данные о воздухе"
          className="fixed bottom-[150px] md:bottom-[86px] right-[19px] md:right-[28px] z-30 size-[45px] rounded-full bg-white text-[#007de4] flex items-center justify-center shadow-[0_4px_16px_rgba(0,30,80,0.12)] disabled:opacity-70"
        >
          <RefreshCw className={`size-[20px] ${isRefreshing ? "animate-spin" : ""}`} />
        </motion.button>
      )}

      {/* Locate Me Button */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={handleLocateMe}
        aria-label="Моё местоположение"
        className="fixed bottom-[96px] md:bottom-[28px] right-[19px] md:right-[28px] z-30 size-[45px] rounded-full bg-white text-[#007de4] flex items-center justify-center shadow-[0_4px_16px_rgba(0,30,80,0.12)]"
      >
        <LocateFixed className="size-[20px]" />
      </motion.button>

      {/* Selected Spot Floating Card above BottomNav */}
      <AnimatePresence>
        {selectedSpot && (
          <motion.div
            initial={{ opacity: 0, y: 16, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 16, filter: "blur(4px)" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-[94px] md:bottom-[28px] left-1/2 -translate-x-1/2 md:left-[28px] md:translate-x-0 w-[calc(100%-38px)] max-w-[355px] md:max-w-[420px] bg-white rounded-[24px] p-[16px] md:p-[20px] z-40 shadow-[0_8px_30px_rgba(0,25,70,0.14)]"
          >
            <div className="flex items-start justify-between gap-[10px]">
              <div className="min-w-0">
                <div className="flex items-center gap-[8px]">
                  <h3 className="text-[17px] font-semibold text-[#323232] truncate">
                    {selectedSpot.name}
                  </h3>
                  {selectedSpot.aqi !== undefined && (
                    <span
                      style={{ backgroundColor: getAqiColor(selectedSpot.aqi).bg }}
                      className="px-[8px] py-[2px] rounded-full text-white text-[13px] font-semibold shrink-0"
                    >
                      AQI {selectedSpot.aqi}
                    </span>
                  )}
                </div>
                <p className="text-[14px] text-[#8a94a6] mt-[4px] leading-[1.35]">
                  {selectedSpot.subtitle}
                </p>

                {selectedSpot.tags && selectedSpot.tags.length > 0 && (
                  <div className="flex flex-wrap gap-[5px] mt-[8px]">
                    {selectedSpot.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-[8px] py-[2px] rounded-full bg-[#deeaff] text-[#007de4] text-[12px] font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedSpot(null)}
                className="size-[32px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232] shrink-0"
              >
                <X className="size-[16px]" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
