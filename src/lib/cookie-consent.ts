export interface CookieConsent {
  necessary: true;
  analytics: boolean;
  updatedAt: string;
}

export const COOKIE_CONSENT_KEY = "kido_cookie_consent_v1";
export const COOKIE_CONSENT_COOKIE = "kido_cookie_consent";
export const COOKIE_CONSENT_EVENT = "kido-cookie-consent-changed";
const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function getCookieConsent(): CookieConsent | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CookieConsent>;
      if (typeof parsed.analytics === "boolean" && typeof parsed.updatedAt === "string") {
        return {
          necessary: true,
          analytics: parsed.analytics,
          updatedAt: parsed.updatedAt,
        };
      }
    }
  } catch {
    // Ignore storage access errors (private mode / restricted WebView)
  }

  try {
    const match = document.cookie.match(
      new RegExp(`(?:^|; )${COOKIE_CONSENT_COOKIE}=(all|essential)`)
    );
    if (match) {
      return {
        necessary: true,
        analytics: match[1] === "all",
        updatedAt: "",
      };
    }
  } catch {
    // Ignore cookie read errors
  }

  return null;
}

export function saveCookieConsent(analytics: boolean): CookieConsent {
  const consent: CookieConsent = {
    necessary: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
    } catch {
      // Ignore storage write errors
    }

    try {
      const value = analytics ? "all" : "essential";
      document.cookie = `${COOKIE_CONSENT_COOKIE}=${value}; path=/; max-age=${ONE_YEAR_SECONDS}; SameSite=Lax`;
    } catch {
      // Ignore cookie write errors
    }

    window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
  }

  return consent;
}

export function isAnalyticsAllowed(): boolean {
  const consent = getCookieConsent();
  return consent?.analytics !== false;
}
