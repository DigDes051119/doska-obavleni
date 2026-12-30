"use client";

export interface InAppBrowserInfo {
  isInApp: boolean;
  appName: string | null;
  isAndroid: boolean;
  isIOS: boolean;
}

export function detectInAppBrowser(): InAppBrowserInfo {
  if (typeof navigator === "undefined") {
    return { isInApp: false, appName: null, isAndroid: false, isIOS: false };
  }

  const ua = navigator.userAgent || "";
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  let appName: string | null = null;
  if (/Instagram/i.test(ua)) {
    appName = "Instagram";
  } else if (/Threads|Barcelona/i.test(ua)) {
    appName = "Threads";
  } else if (/FBAN|FBAV|FB_IAB/i.test(ua)) {
    appName = "Facebook";
  } else if (/BytedanceWebview|musical_ly|TikTok/i.test(ua)) {
    appName = "TikTok";
  }

  return {
    isInApp: Boolean(appName),
    appName,
    isAndroid,
    isIOS,
  };
}

export function getAndroidChromeIntentUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `intent://${parsed.host}${parsed.pathname}${parsed.search}#Intent;scheme=https;package=com.android.chrome;end`;
  } catch {
    return url;
  }
}

export function hasSupabaseAuthCookie(): boolean {
  if (typeof document === "undefined") return false;
  return /(?:^|;\s*)sb-[^=]+=/.test(document.cookie);
}
