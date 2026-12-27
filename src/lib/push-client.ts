"use client";

export type PushUiState =
  | "unsupported"
  | "needs-ios-install"
  | "denied"
  | "subscribed"
  | "unsubscribed";

const PUSH_OPTOUT_KEY = "kido_push_optout";

export function isPushOptedOut(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(PUSH_OPTOUT_KEY) === "1";
  } catch {
    return false;
  }
}

export function setPushOptOut(value: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      window.localStorage.setItem(PUSH_OPTOUT_KEY, "1");
    } else {
      window.localStorage.removeItem(PUSH_OPTOUT_KEY);
    }
  } catch {
    // ignore
  }
}

export function isStandalonePwa(): boolean {
  if (typeof window === "undefined") return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches === true ||
    nav.standalone === true
  );
}

export function isIosDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function isPushApiSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }
  try {
    return await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  } catch {
    return null;
  }
}

export async function getPushUiState(): Promise<PushUiState> {
  if (typeof window === "undefined") return "unsupported";
  if (isIosDevice() && !isStandalonePwa() && !isPushApiSupported()) {
    return "needs-ios-install";
  }
  if (!isPushApiSupported()) {
    return "unsupported";
  }
  if (Notification.permission === "denied") {
    return "denied";
  }

  try {
    const reg =
      (await navigator.serviceWorker.getRegistration("/sw.js")) ||
      (await navigator.serviceWorker.ready);
    const sub = await reg.pushManager.getSubscription();
    return sub ? "subscribed" : "unsubscribed";
  } catch {
    return "unsubscribed";
  }
}

export async function subscribeToPush(
  segment: "parent" | "business" = "parent"
): Promise<{ ok: boolean; error?: string; state: PushUiState }> {
  if (isIosDevice() && !isStandalonePwa() && !isPushApiSupported()) {
    return {
      ok: false,
      error: "Сначала добавьте сайт на экран «Домой» в Safari",
      state: "needs-ios-install",
    };
  }
  if (!isPushApiSupported()) {
    return { ok: false, error: "Ваш браузер не поддерживает Push-уведомления", state: "unsupported" };
  }

  let vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";
  if (!vapidPublicKey) {
    try {
      const keyRes = await fetch("/api/push/subscribe", { cache: "no-store" });
      if (keyRes.ok) {
        const keyJson = (await keyRes.json()) as { publicKey?: string | null };
        vapidPublicKey = keyJson.publicKey || "";
      }
    } catch {
      // ignore
    }
  }
  if (!vapidPublicKey) {
    return {
      ok: false,
      error: "VAPID-ключ не настроен на сервере",
      state: "unsubscribed",
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      error: "Разрешение на уведомления отклонено",
      state: permission === "denied" ? "denied" : "unsubscribed",
    };
  }

  const reg = (await registerServiceWorker()) || (await navigator.serviceWorker.ready);
  await navigator.serviceWorker.ready;

  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    const keyBytes = urlBase64ToUint8Array(vapidPublicKey);
    const keyCopy = new Uint8Array(keyBytes.byteLength);
    keyCopy.set(keyBytes);
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyCopy.buffer,
    });
  }

  const json = sub.toJSON();
  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      endpoint: json.endpoint,
      keys: json.keys,
      segment,
      isStandalone: isStandalonePwa(),
    }),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return {
      ok: false,
      error: data.error || "Не удалось сохранить подписку",
      state: "unsubscribed",
    };
  }

  setPushOptOut(false);
  return { ok: true, state: "subscribed" };
}

export async function unsubscribeFromPush(): Promise<{ ok: boolean; state: PushUiState }> {
  setPushOptOut(true);
  if (!isPushApiSupported()) return { ok: false, state: "unsupported" };

  try {
    const reg =
      (await navigator.serviceWorker.getRegistration("/sw.js")) ||
      (await navigator.serviceWorker.ready);
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/push/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint: sub.endpoint }),
      });
      await sub.unsubscribe();
    }
    return { ok: true, state: "unsubscribed" };
  } catch {
    return { ok: false, state: "subscribed" };
  }
}
