import type { UserPlan } from "@/types/database";

export interface PlanConfig {
  id: UserPlan;
  name: string;
  priceLabel: string;
  maxAds: number | null; // null = combined or unlimited
  maxServices: number | null;
  maxTotalListings: number | null; // null = unlimited
  maxPhotos: number;
  canEditOrDelete: boolean;
  weeklyViewsLimit: number | null; // null = unlimited
  isVerified: boolean;
  features: string[];
}

export const PLAN_CONFIGS: Record<UserPlan, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    priceLabel: "Бесплатно",
    maxAds: 2,
    maxServices: 1,
    maxTotalListings: 3,
    maxPhotos: 3,
    canEditOrDelete: false,
    weeklyViewsLimit: 10,
    isVerified: false,
    features: [
      "До 2 объявлений и 1 услуги (до 3 фото)",
      "До 10 просмотров деталей объявлений в неделю",
      "Удаление карточек без сброса лимита (без редактирования)",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceLabel: "490 с / мес",
    maxAds: null,
    maxServices: null,
    maxTotalListings: 25,
    maxPhotos: 8,
    canEditOrDelete: true,
    weeklyViewsLimit: null,
    isVerified: true,
    features: [
      "До 25 публикаций (объявления и услуги)",
      "Статус профиля «Проверен»",
      "Безлимитные просмотры деталей объявлений",
      "Редактирование, архив и удаление карточек",
    ],
  },
  max: {
    id: "max",
    name: "Max",
    priceLabel: "990 с / мес",
    maxAds: null,
    maxServices: null,
    maxTotalListings: null,
    maxPhotos: 8,
    canEditOrDelete: true,
    weeklyViewsLimit: null,
    isVerified: true,
    features: [
      "Безлимитные публикации (объявления и услуги)",
      "Статус профиля «Проверен»",
      "Безлимитные просмотры деталей объявлений",
      "Полное управление карточками без ограничений",
    ],
  },
};

export function getPlanConfig(plan?: string | null): PlanConfig {
  if (plan === "pro") return PLAN_CONFIGS.pro;
  if (plan === "max") return PLAN_CONFIGS.max;
  return PLAN_CONFIGS.free;
}
