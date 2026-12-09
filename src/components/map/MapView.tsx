"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Wind, Trees, Baby, X } from "lucide-react";
import type { AirStation } from "@/app/api/air-quality/route";
import "leaflet/dist/leaflet.css";

type MapFilter = "air" | "parks" | "playgrounds";

interface MapSpot {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lon: number;
  aqi?: number;
}

const BISHKEK_PARKS: MapSpot[] = [
  {
    id: "park-1",
    name: "Парк Ынтымак",
    subtitle: "Широкие аллеи для колясок и свежий воздух у Южных ворот",
    lat: 42.8256,
    lon: 74.5872,
  },
  {
    id: "park-2",
    name: "Парк им. Ататюрка",
    subtitle: "Большая зелёная зона, тень деревьев и прогулочные дорожки",
    lat: 42.8384,
    lon: 74.5968,
  },
  {
    id: "park-3",
    name: "Дубовый парк",
    subtitle: "Тихий центр, многолетние дубы и скамейки для отдыха",
    lat: 42.8768,
    lon: 74.6062,
  },
  {
    id: "park-4",
    name: "Парк Победы (Южные ворота)",
    subtitle: "Просторная зона для семейных прогулок",
    lat: 42.8214,
    lon: 74.6041,
  },
  {
    id: "park-5",
    name: "Ботанический сад",
    subtitle: "Уютные тропинки среди редких деревьев",
    lat: 42.8529,
    lon: 74.6327,
  },
];

const BISHKEK_PLAYGROUNDS: MapSpot[] = [
  {
    id: "pg-1",
    name: "Детская площадка Ынтымак-2",
    subtitle: "Современные горки, качели и безопасное покрытие",
    lat: 42.8235,
    lon: 74.5845,
  },
  {
    id: "pg-2",
    name: "Игровая зона в Аламедин-1",
    subtitle: "Закрытый двор с качелями для малышей",
    lat: 42.8792,
    lon: 74.6512,
  },
  {
    id: "pg-3",
    name: "Площадка у Филармонии",
    subtitle: "Центр города, удобный заезд с коляской",
    lat: 42.8758,
    lon: 74.5882,
  },
  {
    id: "pg-4",
    name: "Семейная зона в Джале",
    subtitle: "Детский городок и спортивная площадка",
    lat: 42.8362,
    lon: 74.5505,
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
  const [selectedSpot, setSelectedSpot] = useState<MapSpot | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const markersLayerRef = useRef<import("leaflet").LayerGroup | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/air-quality")
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && Array.isArray(json.stations)) {
          setAirStations(json.stations);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize Leaflet map once
  useEffect(() => {
    let mounted = true;
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    import("leaflet").then((L) => {
      if (!mounted || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [42.858, 74.595],
        zoom: 12,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer(
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        { maxZoom: 18 }
      ).addTo(map);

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

  // Update markers when filter or airStations change
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    import("leaflet").then((L) => {
      layer.clearLayers();
      setSelectedSpot(null);

      let spots: MapSpot[] = [];
      if (filter === "air") {
        spots = airStations.map((s) => ({
          id: `air-${s.uid}`,
          name: s.name,
          subtitle: getAqiColor(s.aqi).label,
          lat: s.lat,
          lon: s.lon,
          aqi: s.aqi,
        }));
      } else if (filter === "parks") {
        spots = BISHKEK_PARKS;
      } else {
        spots = BISHKEK_PLAYGROUNDS;
      }

      spots.forEach((spot) => {
        let html = "";
        if (filter === "air" && spot.aqi !== undefined) {
          const { bg } = getAqiColor(spot.aqi);
          const zone = L.circle([spot.lat, spot.lon], {
            radius: 2100,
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
          html = `<div style="display:inline-block;width:max-content;background:#16a34a;color:#fff;font-weight:500;font-size:11px;padding:5px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,0.18);border:2px solid #fff;white-space:nowrap;">🌳 Парк</div>`;
        } else {
          html = `<div style="display:inline-block;width:max-content;background:#007de4;color:#fff;font-weight:500;font-size:11px;padding:5px 10px;border-radius:999px;box-shadow:0 4px 12px rgba(0,0,0,0.18);border:2px solid #fff;white-space:nowrap;">🛝 Площадка</div>`;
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

  const tabs: { id: MapFilter; label: string; icon: typeof Wind }[] = [
    { id: "air", label: "Воздух", icon: Wind },
    { id: "parks", label: "Парки", icon: Trees },
    { id: "playgrounds", label: "Площадки", icon: Baby },
  ];

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#e9f0fb]">
      {/* Top Floating Filter Pills */}
      <header className="fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-[393px] z-30 px-[19px] pt-[19px]">
        <div className="h-[45px] bg-white rounded-full p-[4px] flex items-center relative shadow-[0_4px_18px_rgba(0,30,80,0.08)]">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative flex-1 h-full rounded-full text-[13px] font-medium flex items-center justify-center gap-[5px] transition-colors z-10 ${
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
                <Icon className="size-[15px] shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Full-screen Map */}
      <div ref={mapContainerRef} className="w-full h-full z-10" />

      {/* Selected Spot Floating Card above BottomNav */}
      <AnimatePresence>
        {selectedSpot && (
          <motion.div
            initial={{ opacity: 0, y: 16, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: 16, filter: "blur(4px)" }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-[94px] left-1/2 -translate-x-1/2 w-[calc(100%-38px)] max-w-[355px] bg-white rounded-[24px] p-[16px] z-30 shadow-[0_8px_30px_rgba(0,25,70,0.12)]"
          >
            <div className="flex items-start justify-between gap-[10px]">
              <div className="min-w-0">
                <div className="flex items-center gap-[8px]">
                  <h3 className="text-[15px] font-semibold text-[#323232] truncate">
                    {selectedSpot.name}
                  </h3>
                  {selectedSpot.aqi !== undefined && (
                    <span
                      style={{ backgroundColor: getAqiColor(selectedSpot.aqi).bg }}
                      className="px-[8px] py-[2px] rounded-full text-white text-[11px] font-semibold shrink-0"
                    >
                      AQI {selectedSpot.aqi}
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#8a94a6] mt-[4px] leading-[1.35]">
                  {selectedSpot.subtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSpot(null)}
                className="size-[28px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232] shrink-0"
              >
                <X className="size-[14px]" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
