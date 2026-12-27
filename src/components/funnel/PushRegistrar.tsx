"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  getPushUiState,
  isPushApiSupported,
  isPushOptedOut,
  registerServiceWorker,
  subscribeToPush,
} from "@/lib/push-client";

const PROMPTED_SESSION_KEY = "kido_push_prompted";

export function PushRegistrar() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname?.startsWith("/admin")) return;
    if (window.location.hostname.startsWith("admin.")) return;

    void registerServiceWorker();

    if (isPushOptedOut() || !isPushApiSupported()) return;

    let cancelled = false;
    let cleanupListener: (() => void) | null = null;

    async function initAutoPush() {
      const state = await getPushUiState();
      if (cancelled || state === "subscribed" || state === "denied" || state === "unsupported") {
        return;
      }

      if (Notification.permission === "granted") {
        await subscribeToPush("parent");
        return;
      }

      // First user interaction triggers browser permission prompt once per session
      try {
        if (window.sessionStorage.getItem(PROMPTED_SESSION_KEY) === "1") return;
      } catch {
        // ignore
      }

      const onFirstGesture = () => {
        if (cancelled || isPushOptedOut()) return;
        try {
          window.sessionStorage.setItem(PROMPTED_SESSION_KEY, "1");
        } catch {
          // ignore
        }
        void subscribeToPush("parent");
      };

      window.addEventListener("click", onFirstGesture, { once: true });
      cleanupListener = () => window.removeEventListener("click", onFirstGesture);
    }

    void initAutoPush();

    return () => {
      cancelled = true;
      cleanupListener?.();
    };
  }, [pathname]);

  return null;
}
