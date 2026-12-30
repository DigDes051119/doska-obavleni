"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isAnalyticsAllowed } from "@/lib/cookie-consent";

function detect(ua: string) {
  const isTablet = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua);
  const isMobile = !isTablet && /Mobi|iPhone|iPod|Android|IEMobile|Opera Mini/i.test(ua);
  const device = isTablet ? "tablet" : isMobile ? "mobile" : "desktop";

  let os = "Другая";
  if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Windows/i.test(ua)) os = "Windows";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  let browser = "Другой";
  if (/Instagram/i.test(ua)) browser = "Instagram";
  else if (/Threads|Barcelona/i.test(ua)) browser = "Threads";
  else if (/FBAN|FBAV/i.test(ua)) browser = "Facebook";
  else if (/Telegram/i.test(ua)) browser = "Telegram";
  else if (/YaBrowser/i.test(ua)) browser = "Яндекс";
  else if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/SamsungBrowser/i.test(ua)) browser = "Samsung";
  else if (/CriOS|Chrome/i.test(ua)) browser = "Chrome";
  else if (/FxiOS|Firefox/i.test(ua)) browser = "Firefox";
  else if (/Safari/i.test(ua)) browser = "Safari";

  return { device, os, browser };
}

let fallbackVisitorId: string | null = null;

function generateVisitorId(): string {
  return (
    crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
  ).slice(0, 64);
}

function getVisitorId(): string {
  try {
    let id = window.localStorage.getItem("kido_vid");
    if (!id) {
      id = generateVisitorId();
      window.localStorage.setItem("kido_vid", id);
    }
    return id;
  } catch {
    try {
      let id = window.sessionStorage.getItem("kido_vid");
      if (!id) {
        id = generateVisitorId();
        window.sessionStorage.setItem("kido_vid", id);
      }
      return id;
    } catch {
      if (!fallbackVisitorId) {
        fallbackVisitorId = generateVisitorId();
      }
      return fallbackVisitorId;
    }
  }
}

export function VisitTracker() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (typeof window === "undefined") return;
    if (window.location.hostname.startsWith("admin.")) return;
    if (/bot|crawl|spider|slurp/i.test(navigator.userAgent)) return;
    if (!isAnalyticsAllowed()) return;

    // Deduplicate identical route visits within 3 minutes to protect DB writes during traffic spikes
    const dedupKey = `kido_visit_dedup_v1:${pathname}`;
    try {
      const lastTs = Number(window.sessionStorage.getItem(dedupKey) || 0);
      if (lastTs && Date.now() - lastTs < 180_000) return;
      window.sessionStorage.setItem(dedupKey, String(Date.now()));
    } catch {
      // Ignore sessionStorage errors
    }

    const visitorId = getVisitorId();

    const { device, os, browser } = detect(navigator.userAgent);
    let referrer: string | null = null;
    try {
      if (document.referrer && new URL(document.referrer).host !== window.location.host) {
        referrer = new URL(document.referrer).host.slice(0, 300);
      }
    } catch {
      referrer = null;
    }

    createClient()
      .from("page_visits")
      .insert({
        visitor_id: visitorId,
        path: pathname.slice(0, 300),
        device,
        os,
        browser,
        referrer,
      })
      .then(() => {});
  }, [pathname]);

  return null;
}
