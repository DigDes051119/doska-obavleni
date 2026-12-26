"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import {
  COOKIE_CONSENT_EVENT,
  COOKIE_CONSENT_KEY,
  getCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";

const THIRD_PARTY_TRACKER_PATTERNS = [
  { label: "Google Tag Manager", match: /googletagmanager\.com/i },
  { label: "Google Analytics", match: /google-analytics\.com|analytics\.google\.com/i },
  { label: "DoubleClick Ads", match: /doubleclick\.net/i },
  { label: "Meta / Facebook Pixel", match: /connect\.facebook\.net|facebook\.com\/tr/i },
  { label: "Яндекс.Метрика", match: /mc\.yandex\.ru/i },
  { label: "TikTok Pixel", match: /analytics\.tiktok\.com/i },
  { label: "Hotjar", match: /hotjar\.com/i },
  { label: "Amplitude", match: /amplitude\.com/i },
  { label: "Mixpanel", match: /mixpanel\.com/i },
];

interface ScanResult {
  checkedAt: string;
  detectedTrackers: string[];
  scriptsChecked: number;
  resourcesChecked: number;
  cookieCount: number;
  hasVisitorId: boolean;
  consentState: "all" | "essential" | "unset";
}

interface SdkRegistryItem {
  name: string;
  category: string;
  purpose: string;
  status: "active" | "optional" | "disabled";
  statusLabel: string;
}

const SDK_REGISTRY: SdkRegistryItem[] = [
  {
    name: "Supabase JS / SSR",
    category: "Обязательный",
    purpose: "Авторизация через Google, база данных объявлений и хранение фото.",
    status: "active",
    statusLabel: "Активен",
  },
  {
    name: "Leaflet + OpenStreetMap",
    category: "Функциональный",
    purpose: "Отображение интерактивной карты Бишкека, парков и площадок.",
    status: "active",
    statusLabel: "Активен",
  },
  {
    name: "WAQI / Sensor.Community / Open-Meteo",
    category: "Серверный API",
    purpose: "Запросы о качестве воздуха идут через наш сервер /api/air-quality — IP пользователя не передаётся.",
    status: "active",
    statusLabel: "Через сервер",
  },
  {
    name: "Kido First-Party Analytics",
    category: "Аналитический",
    purpose: "Собственный анонимный счётчик посещаемости без сторонних рекламных сетей. Можно отключить.",
    status: "optional",
    statusLabel: "Управляется",
  },
  {
    name: "Рекламные SDK (GA4, Meta Pixel, Метрика)",
    category: "Маркетинг",
    purpose: "Сторонние рекламные и профилирующие трекеры не установлены.",
    status: "disabled",
    statusLabel: "Не подключены",
  },
];

function runBrowserScan(): ScanResult {
  const urls: string[] = [];

  try {
    document.querySelectorAll("script[src]").forEach((el) => {
      const src = el.getAttribute("src");
      if (src) urls.push(src);
    });
  } catch {
    // ignore
  }

  let resourcesChecked = 0;
  try {
    const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
    resourcesChecked = entries.length;
    for (const entry of entries) {
      if (entry.name) urls.push(entry.name);
    }
  } catch {
    // ignore
  }

  const found = new Set<string>();
  for (const url of urls) {
    for (const pattern of THIRD_PARTY_TRACKER_PATTERNS) {
      if (pattern.match.test(url)) {
        found.add(pattern.label);
      }
    }
  }

  let cookieCount = 0;
  try {
    const raw = document.cookie.trim();
    cookieCount = raw ? raw.split(";").filter(Boolean).length : 0;
  } catch {
    cookieCount = 0;
  }

  let hasVisitorId = false;
  try {
    hasVisitorId = Boolean(window.localStorage.getItem("kido_vid"));
  } catch {
    hasVisitorId = false;
  }

  const consent = getCookieConsent();
  const consentState: ScanResult["consentState"] =
    consent === null ? "unset" : consent.analytics ? "all" : "essential";

  const now = new Date();
  const checkedAt = `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}:${String(now.getSeconds()).padStart(2, "0")}`;

  return {
    checkedAt,
    detectedTrackers: Array.from(found),
    scriptsChecked: document.querySelectorAll("script[src]").length,
    resourcesChecked,
    cookieCount,
    hasVisitorId,
    consentState,
  };
}

export function SdkCheckView() {
  const [scan, setScan] = useState<ScanResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  const performScan = useCallback(() => {
    setIsScanning(true);
    window.setTimeout(() => {
      setScan(runBrowserScan());
      setIsScanning(false);
    }, 280);
  }, []);

  useEffect(() => {
    performScan();
    window.addEventListener(COOKIE_CONSENT_EVENT, performScan);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, performScan);
  }, [performScan]);

  function handleToggleAnalytics() {
    const consent = getCookieConsent();
    const next = consent?.analytics === false;
    saveCookieConsent(next);
  }

  const isClean = scan ? scan.detectedTrackers.length === 0 : true;
  const consentLabel =
    scan?.consentState === "all"
      ? "Приняты все"
      : scan?.consentState === "essential"
        ? "Только необходимые"
        : "Не выбран (по умолчанию включена)";

  return (
    <div className="space-y-[12px]">
      {/* Scan Summary */}
      <section className="bg-white rounded-[26px] p-[18px] space-y-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]">
        <div className="flex items-start justify-between gap-[10px]">
          <div className="flex items-start gap-[12px] min-w-0">
            <div
              className={`size-[42px] rounded-full flex items-center justify-center shrink-0 ${
                isClean ? "bg-[#e7f8ee] text-[#16a34a]" : "bg-[#fff4e5] text-[#ea580c]"
              }`}
            >
              {isClean ? (
                <ShieldCheck className="size-[22px]" />
              ) : (
                <AlertTriangle className="size-[22px]" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[#323232] leading-tight">
                {scan
                  ? isClean
                    ? "Проверка пройдена"
                    : `Найдено трекеров: ${scan.detectedTrackers.length}`
                  : "Выполняем проверку..."}
              </h2>
              <p className="text-[12px] text-[#8a94a6] mt-[3px] leading-[1.35]">
                {scan
                  ? isClean
                    ? "0 сторонних рекламных трекеров обнаружено в браузере."
                    : scan.detectedTrackers.join(", ")
                  : "Сканируем загруженные скрипты и ресурсы"}
              </p>
            </div>
          </div>
        </div>

        {scan && (
          <div className="grid grid-cols-3 gap-[8px]">
            <div className="rounded-[18px] bg-[#f7faff] p-[10px] text-center">
              <p className="text-[18px] font-semibold text-[#323232] leading-none">
                {scan.detectedTrackers.length}
              </p>
              <p className="text-[11px] text-[#8a94a6] mt-[4px]">Трекеров</p>
            </div>
            <div className="rounded-[18px] bg-[#f7faff] p-[10px] text-center">
              <p className="text-[18px] font-semibold text-[#323232] leading-none">
                {scan.scriptsChecked}
              </p>
              <p className="text-[11px] text-[#8a94a6] mt-[4px]">Скриптов</p>
            </div>
            <div className="rounded-[18px] bg-[#f7faff] p-[10px] text-center">
              <p className="text-[18px] font-semibold text-[#323232] leading-none">
                {scan.cookieCount}
              </p>
              <p className="text-[11px] text-[#8a94a6] mt-[4px]">Cookie</p>
            </div>
          </div>
        )}

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={performScan}
          disabled={isScanning}
          className="w-full h-[44px] rounded-full bg-[#007de4] text-white text-[13px] font-medium flex items-center justify-center gap-[8px] shadow-[0_4px_12px_rgba(0,125,228,0.22)] disabled:opacity-75"
        >
          <RefreshCw className={`size-[15px] ${isScanning ? "animate-spin" : ""}`} />
          {isScanning ? "Проверяем..." : "Повторить проверку"}
        </motion.button>

        {scan && (
          <p className="text-[11px] text-[#8a94a6] text-center">
            Проверено в {scan.checkedAt} · ресурсов просмотрено: {scan.resourcesChecked}
          </p>
        )}
      </section>

      {/* Local Storage / Consent Diagnostics */}
      <section className="bg-white rounded-[26px] p-[18px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]">
        <div className="flex items-center gap-[8px]">
          <Database className="size-[16px] text-[#007de4]" />
          <h2 className="text-[15px] font-semibold text-[#323232]">
            Состояние в вашем браузере
          </h2>
        </div>

        <div className="divide-y divide-[#f0f4fa] text-[13px]">
          <div className="py-[9px] flex items-center justify-between gap-[10px]">
            <span className="text-[#8a94a6]">Согласие Cookie</span>
            <span className="font-medium text-[#323232] text-right">{consentLabel}</span>
          </div>
          <div className="py-[9px] flex items-center justify-between gap-[10px]">
            <span className="text-[#8a94a6]">Ключ выбора</span>
            <code className="text-[11px] bg-[#f7faff] px-[7px] py-[2px] rounded-full text-[#323232]">
              {COOKIE_CONSENT_KEY}
            </code>
          </div>
          <div className="py-[9px] flex items-center justify-between gap-[10px]">
            <span className="text-[#8a94a6]">ID аналитики (kido_vid)</span>
            <span className="font-medium text-[#323232]">
              {scan?.hasVisitorId ? "Создан" : "Отсутствует"}
            </span>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={handleToggleAnalytics}
          className="w-full h-[40px] rounded-full bg-[#f0f4fa] text-[#323232] text-[12px] font-medium"
        >
          {scan?.consentState === "essential"
            ? "Включить собственную аналитику"
            : "Отключить собственную аналитику"}
        </motion.button>
      </section>

      {/* SDK Registry */}
      <section className="bg-white rounded-[26px] p-[18px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]">
        <h2 className="text-[15px] font-semibold text-[#323232]">
          Реестр модулей и SDK
        </h2>

        <div className="space-y-[10px]">
          {SDK_REGISTRY.map((item) => {
            const Icon =
              item.status === "disabled"
                ? XCircle
                : item.status === "optional"
                  ? AlertTriangle
                  : CheckCircle2;
            const badgeClass =
              item.status === "active"
                ? "bg-[#e7f8ee] text-[#16a34a]"
                : item.status === "optional"
                  ? "bg-[#deeaff] text-[#007de4]"
                  : "bg-[#f0f4fa] text-[#8a94a6]";
            const iconClass =
              item.status === "active"
                ? "text-[#16a34a]"
                : item.status === "optional"
                  ? "text-[#007de4]"
                  : "text-[#8a94a6]";

            return (
              <div
                key={item.name}
                className="rounded-[18px] bg-[#f7faff] p-[12px] space-y-[5px]"
              >
                <div className="flex items-start justify-between gap-[8px]">
                  <div className="flex items-start gap-[8px] min-w-0">
                    <Icon className={`size-[16px] mt-[1px] shrink-0 ${iconClass}`} />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#323232] leading-snug">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-[#8a94a6]">{item.category}</p>
                    </div>
                  </div>
                  <span
                    className={`px-[8px] py-[2px] rounded-full text-[10px] font-semibold whitespace-nowrap shrink-0 ${badgeClass}`}
                  >
                    {item.statusLabel}
                  </span>
                </div>
                <p className="text-[12px] text-[#4a5568] leading-[1.4] pl-[24px]">
                  {item.purpose}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
