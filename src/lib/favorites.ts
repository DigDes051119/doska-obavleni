"use client";

import { useState, useEffect, useCallback } from "react";
import { hasSupabaseAuthCookie } from "@/lib/in-app-browser";

const FAVORITES_STORAGE_KEY = "kido_favorites_v1";
const FAVORITES_EVENT = "kido:favorites-changed";
const VISITOR_STORAGE_KEY = "kido_radar_visitor_v1";

let serverSyncAttempted = false;

export function getOrCreateVisitorId(): string {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(VISITOR_STORAGE_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `v_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(VISITOR_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `v_${Date.now()}`;
  }
}

export function readLocalFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function writeLocalFavorites(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    const unique = Array.from(new Set(ids));
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(unique));
    window.dispatchEvent(
      new CustomEvent(FAVORITES_EVENT, { detail: unique })
    );
  } catch {
    // Ignore storage issues
  }
}

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setFavoriteIds(readLocalFavorites());
    setHydrated(true);

    function onChanged(e: Event) {
      const detail = (e as CustomEvent<string[]>).detail;
      if (Array.isArray(detail)) {
        setFavoriteIds(detail);
      } else {
        setFavoriteIds(readLocalFavorites());
      }
    }

    function onStorage(e: StorageEvent) {
      if (e.key === FAVORITES_STORAGE_KEY) {
        setFavoriteIds(readLocalFavorites());
      }
    }

    window.addEventListener(FAVORITES_EVENT, onChanged);
    window.addEventListener("storage", onStorage);

    if (!serverSyncAttempted && hasSupabaseAuthCookie()) {
      serverSyncAttempted = true;
      fetch("/api/favorites")
        .then(async (res) => {
          if (!res.ok) return;
          const json = await res.json();
          if (!Array.isArray(json.ids)) return;
          const local = readLocalFavorites();
          const merged = Array.from(new Set([...json.ids, ...local]));
          if (merged.length !== local.length || merged.some((id, i) => id !== local[i])) {
            writeLocalFavorites(merged);
          }
          // Push any local-only favorites to the server
          const serverSet = new Set<string>(json.ids);
          for (const id of local) {
            if (!serverSet.has(id)) {
              fetch("/api/favorites", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ listing_id: id }),
              }).catch(() => {});
            }
          }
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener(FAVORITES_EVENT, onChanged);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const isFavorite = useCallback(
    (id: string) => favoriteIds.includes(id),
    [favoriteIds]
  );

  const toggleFavorite = useCallback((id: string) => {
    const current = readLocalFavorites();
    const exists = current.includes(id);
    const next = exists ? current.filter((x) => x !== id) : [id, ...current];
    writeLocalFavorites(next);

    if (hasSupabaseAuthCookie()) {
      if (exists) {
        fetch(`/api/favorites?listing_id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        }).catch(() => {});
      } else {
        fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ listing_id: id }),
        }).catch(() => {});
      }
    }

    return !exists;
  }, []);

  const clearFavorites = useCallback(() => {
    const current = readLocalFavorites();
    writeLocalFavorites([]);
    if (hasSupabaseAuthCookie()) {
      for (const id of current) {
        fetch(`/api/favorites?listing_id=${encodeURIComponent(id)}`, {
          method: "DELETE",
        }).catch(() => {});
      }
    }
  }, []);

  return {
    favoriteIds,
    count: favoriteIds.length,
    hydrated,
    isFavorite,
    toggleFavorite,
    clearFavorites,
  };
}
