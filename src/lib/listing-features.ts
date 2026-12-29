import type { ListingWithDetails } from "@/types/database";

export type AgeGroupId =
  | "0-3m"
  | "3-6m"
  | "6-12m"
  | "1-2y"
  | "2-4y"
  | "4-7y"
  | "7-14y"
  | "all";

export type ChildGender = "any" | "boy" | "girl";

export type TrustTagId =
  | "new_with_tag"
  | "like_new"
  | "no_stains"
  | "hypo_washed"
  | "pet_smoke_free"
  | "bundle_deal"
  | "barter_ok";

export interface ChildProfile {
  name?: string | null;
  ageGroup: Exclude<AgeGroupId, "all">;
  gender: ChildGender;
  heightCm?: number | null;
}

export interface AgeGroupOption {
  id: AgeGroupId;
  label: string;
  shortLabel: string;
  heightRange: string;
  minHeight?: number;
  maxHeight?: number;
  keywords: string[];
}

export const AGE_GROUPS: AgeGroupOption[] = [
  {
    id: "0-3m",
    label: "0–3 мес (50–62 см)",
    shortLabel: "0–3 мес",
    heightRange: "50–62 см",
    minHeight: 0,
    maxHeight: 62,
    keywords: ["0-3", "новорожд", "выписк", "50-56", "56 см", "62 см", "боди", "пелен", "кокон", "люльк"],
  },
  {
    id: "3-6m",
    label: "3–6 мес (62–68 см)",
    shortLabel: "3–6 мес",
    heightRange: "62–68 см",
    minHeight: 63,
    maxHeight: 68,
    keywords: ["3-6", "62 см", "68 см", "68 разм", "ползунк", "шезлон", "мобил", "погремуш"],
  },
  {
    id: "6-12m",
    label: "6–12 мес (68–80 см)",
    shortLabel: "6–12 мес",
    heightRange: "68–80 см",
    minHeight: 69,
    maxHeight: 80,
    keywords: ["6-12", "74 см", "80 см", "74 разм", "80 разм", "ходунк", "стульчик", "манеж", "комбез"],
  },
  {
    id: "1-2y",
    label: "1–2 года (80–92 см)",
    shortLabel: "1–2 года",
    heightRange: "80–92 см",
    minHeight: 81,
    maxHeight: 92,
    keywords: ["1-2", "86 см", "92 см", "86 разм", "92 разм", "1 год", "2 года", "толокар", "беговел"],
  },
  {
    id: "2-4y",
    label: "2–4 года (92–104 см)",
    shortLabel: "2–4 года",
    heightRange: "92–104 см",
    minHeight: 93,
    maxHeight: 104,
    keywords: ["2-4", "98 см", "104 см", "98 разм", "104 разм", "3 года", "4 года", "самокат", "садик"],
  },
  {
    id: "4-7y",
    label: "4–7 лет (104–122 см)",
    shortLabel: "4–7 лет",
    heightRange: "104–122 см",
    minHeight: 105,
    maxHeight: 122,
    keywords: ["4-7", "110", "116", "122", "5 лет", "6 лет", "7 лет", "дошкол", "велосипед"],
  },
  {
    id: "7-14y",
    label: "7–14 лет (122–164 см)",
    shortLabel: "7–14 лет",
    heightRange: "122–164 см",
    minHeight: 123,
    maxHeight: 180,
    keywords: ["7-14", "128", "134", "140", "146", "152", "школ", "рюкзак", "парта", "подрост"],
  },
  {
    id: "all",
    label: "Любой возраст",
    shortLabel: "Любой",
    heightRange: "Универсально",
    keywords: [],
  },
];

export const CHILD_AGE_OPTIONS = AGE_GROUPS.filter(
  (g): g is AgeGroupOption & { id: Exclude<AgeGroupId, "all"> } => g.id !== "all"
);

export const CHILD_GENDERS: { id: ChildGender; label: string }[] = [
  { id: "any", label: "Любой" },
  { id: "boy", label: "Мальчик" },
  { id: "girl", label: "Девочка" },
];

export interface TrustTagOption {
  id: TrustTagId;
  label: string;
  shortLabel: string;
}

export const TRUST_TAGS: TrustTagOption[] = [
  { id: "new_with_tag", label: "Новое с биркой", shortLabel: "С биркой" },
  { id: "like_new", label: "Как новое", shortLabel: "Как новое" },
  { id: "no_stains", label: "Без пятен и дефектов", shortLabel: "Без пятен" },
  { id: "hypo_washed", label: "Постирано детским средством", shortLabel: "Постирано" },
  { id: "pet_smoke_free", label: "Дом без животных и дыма", shortLabel: "Без животных" },
  { id: "bundle_deal", label: "Пакет вещей", shortLabel: "Пакетом" },
  { id: "barter_ok", label: "Готов(а) к обмену", shortLabel: "Обмен" },
];

export const HIGH_SIGNAL_TRUST_TAGS: TrustTagId[] = [
  "new_with_tag",
  "bundle_deal",
  "barter_ok",
];

export function getAgeGroupOption(id?: string | null): AgeGroupOption | null {
  if (!id) return null;
  return AGE_GROUPS.find((g) => g.id === id) ?? null;
}

export function getAgeGroupLabel(id?: string | null, short = false): string | null {
  const opt = getAgeGroupOption(id);
  if (!opt) return null;
  return short ? opt.shortLabel : opt.label;
}

export function getGenderLabel(id?: string | null): string | null {
  if (!id || id === "any") return null;
  return CHILD_GENDERS.find((g) => g.id === id)?.label ?? null;
}

export function getTrustTagOption(id: string): TrustTagOption | null {
  return TRUST_TAGS.find((t) => t.id === id) ?? null;
}

export function getTrustTagLabel(id: string, short = false): string | null {
  const opt = getTrustTagOption(id);
  if (!opt) return null;
  return short ? opt.shortLabel : opt.label;
}

export function heightToAgeGroup(heightCm: number): Exclude<AgeGroupId, "all"> | null {
  if (!Number.isFinite(heightCm) || heightCm < 40 || heightCm > 180) return null;
  const match = CHILD_AGE_OPTIONS.find(
    (g) =>
      g.minHeight !== undefined &&
      g.maxHeight !== undefined &&
      heightCm >= g.minHeight &&
      heightCm <= g.maxHeight
  );
  return match?.id ?? null;
}

export function matchesChildProfile(
  listing: ListingWithDetails,
  child: ChildProfile | null
): boolean {
  if (!child) return true;

  // Gender mismatch filter (explicit boy vs girl)
  if (
    child.gender !== "any" &&
    listing.gender &&
    listing.gender !== "any" &&
    listing.gender !== child.gender
  ) {
    return false;
  }

  // Explicit age_group on listing
  if (listing.age_group) {
    if (listing.age_group === "all") return true;
    return listing.age_group === child.ageGroup;
  }

  // Soft fallback for older listings without explicit age_group:
  // Always keep universal categories (diapers, feeding, giveaway, furniture, strollers, services)
  // unless text clearly contradicts the child's age/gender.
  const text = `${listing.title} ${listing.description}`.toLowerCase();
  const ageOpt = getAgeGroupOption(child.ageGroup);

  if (child.gender === "boy" && /(для девоч|платье|бантик|юбк)/.test(text)) {
    return false;
  }
  if (child.gender === "girl" && /(для мальч)/.test(text)) {
    return false;
  }

  if (ageOpt && ageOpt.keywords.some((kw) => text.includes(kw))) {
    return true;
  }

  // Keep strollers/furniture/care/services if they didn't conflict with gender
  if (listing.type === "service") return true;
  const universalCategoryIds = [2, 3, 5, 6, 7, 8];
  if (universalCategoryIds.includes(listing.category_id)) return true;

  return false;
}

export const CHILD_PROFILE_STORAGE_KEY = "kido_child_profile_v1";
export const CHILD_PROFILE_EVENT = "kido:child-profile-changed";

export function getLocalChildProfile(): ChildProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CHILD_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ChildProfile>;
    if (
      parsed &&
      typeof parsed.ageGroup === "string" &&
      CHILD_AGE_OPTIONS.some((o) => o.id === parsed.ageGroup)
    ) {
      return {
        name: typeof parsed.name === "string" ? parsed.name : null,
        ageGroup: parsed.ageGroup as Exclude<AgeGroupId, "all">,
        gender:
          parsed.gender === "boy" || parsed.gender === "girl"
            ? parsed.gender
            : "any",
        heightCm:
          typeof parsed.heightCm === "number" && Number.isFinite(parsed.heightCm)
            ? parsed.heightCm
            : null,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLocalChildProfile(profile: ChildProfile | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!profile) {
      window.localStorage.removeItem(CHILD_PROFILE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        CHILD_PROFILE_STORAGE_KEY,
        JSON.stringify(profile)
      );
    }
    window.dispatchEvent(
      new CustomEvent(CHILD_PROFILE_EVENT, { detail: profile })
    );
  } catch {
    // Ignore storage quota issues
  }
}
