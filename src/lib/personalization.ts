"use client";

import { matchesChildProfile, type ChildProfile } from "@/lib/listing-features";
import { getPlanConfig } from "@/lib/plans";
import type { ListingType, ListingWithDetails } from "@/types/database";

const STORAGE_PREFIX = "kido_user_signals_v1:";

interface UserSignals {
  queries: string[];
  categoryIds: number[];
  types: ListingType[];
  viewedIds: string[];
}

const EMPTY_SIGNALS: UserSignals = {
  queries: [],
  categoryIds: [],
  types: [],
  viewedIds: [],
};

function getKey(userId?: string | null): string {
  return `${STORAGE_PREFIX}${userId || "guest"}`;
}

function readSignals(userId?: string | null): UserSignals {
  if (typeof window === "undefined") return { ...EMPTY_SIGNALS };
  try {
    const raw = window.localStorage.getItem(getKey(userId));
    if (!raw) return { ...EMPTY_SIGNALS };
    const parsed = JSON.parse(raw) as Partial<UserSignals>;
    return {
      queries: Array.isArray(parsed.queries)
        ? parsed.queries.filter((v): v is string => typeof v === "string").slice(0, 10)
        : [],
      categoryIds: Array.isArray(parsed.categoryIds)
        ? parsed.categoryIds.filter((v): v is number => typeof v === "number").slice(0, 15)
        : [],
      types: Array.isArray(parsed.types)
        ? parsed.types.filter((v): v is ListingType => v === "ad" || v === "service").slice(0, 10)
        : [],
      viewedIds: Array.isArray(parsed.viewedIds)
        ? parsed.viewedIds.filter((v): v is string => typeof v === "string").slice(0, 25)
        : [],
    };
  } catch {
    return { ...EMPTY_SIGNALS };
  }
}

function writeSignals(signals: UserSignals, userId?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(getKey(userId), JSON.stringify(signals));
  } catch {
    // Ignore storage quota errors
  }
}

function pushUnique<T>(list: T[], item: T, max: number): T[] {
  return [item, ...list.filter((v) => v !== item)].slice(0, max);
}

function mergeSignals(userId?: string | null): UserSignals {
  const guest = readSignals(null);
  if (!userId) return guest;
  const user = readSignals(userId);
  return {
    queries: [...user.queries, ...guest.queries.filter((q) => !user.queries.includes(q))].slice(0, 10),
    categoryIds: [
      ...user.categoryIds,
      ...guest.categoryIds.filter((c) => !user.categoryIds.includes(c)),
    ].slice(0, 15),
    types: [...user.types, ...guest.types].slice(0, 10),
    viewedIds: [
      ...user.viewedIds,
      ...guest.viewedIds.filter((id) => !user.viewedIds.includes(id)),
    ].slice(0, 25),
  };
}

export function recordSearchQuery(query: string, userId?: string | null): void {
  const normalized = query.trim().toLowerCase();
  if (normalized.length < 2) return;
  const current = readSignals(userId);
  current.queries = pushUnique(current.queries, normalized, 10);
  writeSignals(current, userId);
}

export function recordCategoryVisit(categoryId: number, userId?: string | null): void {
  if (!Number.isFinite(categoryId) || categoryId <= 0) return;
  const current = readSignals(userId);
  current.categoryIds = pushUnique(current.categoryIds, categoryId, 15);
  writeSignals(current, userId);
}

export function recordListingView(
  listing: { id: string; category_id: number; type: ListingType; title: string },
  userId?: string | null
): void {
  const current = readSignals(userId);
  current.viewedIds = pushUnique(current.viewedIds, listing.id, 25);
  current.categoryIds = pushUnique(current.categoryIds, listing.category_id, 15);
  current.types = [listing.type, ...current.types].slice(0, 10);
  writeSignals(current, userId);
}

export function rankListingsForUser(
  listings: ListingWithDetails[],
  userId?: string | null,
  childProfile?: ChildProfile | null
): { listings: ListingWithDetails[]; isPersonalized: boolean } {
  const signals = mergeSignals(userId);
  const hasSignals =
    signals.queries.length > 0 ||
    signals.categoryIds.length > 0 ||
    signals.viewedIds.length > 0 ||
    Boolean(childProfile);

  if (!hasSignals) {
    return { listings, isPersonalized: false };
  }

  const queryKeywords = signals.queries.map((q, idx) => ({
    idx,
    words: q
      .split(/\s+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 2),
  }));

  const scored = listings.map((item) => {
    let score = 0;
    const haystack = `${item.title} ${item.description}`.toLowerCase();

    for (const qk of queryKeywords) {
      if (qk.words.some((w) => haystack.includes(w))) {
        score += Math.max(15, 35 - qk.idx * 2);
        break;
      }
    }

    const catIdx = signals.categoryIds.indexOf(item.category_id);
    if (catIdx >= 0) {
      score += Math.max(8, 20 - catIdx);
    }

    if (signals.types.includes(item.type)) {
      score += 6;
    }

    if (childProfile && matchesChildProfile(item, childProfile)) {
      score += 15;
    }

    const priorityWeight = getPlanConfig(item.author?.plan).priorityWeight;
    const createdMs = Date.parse(item.created_at) || 0;
    return { item, priorityWeight, score, createdMs };
  });

  scored.sort((a, b) => {
    if (b.priorityWeight !== a.priorityWeight) return b.priorityWeight - a.priorityWeight;
    if (b.score !== a.score) return b.score - a.score;
    return b.createdMs - a.createdMs;
  });

  return {
    listings: scored.map((s) => s.item),
    isPersonalized: true,
  };
}
