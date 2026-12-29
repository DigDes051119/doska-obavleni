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
  canAddSocialLink: boolean;
  hasCardStats: boolean;
  hasHomeVisitBadge: boolean;
  priorityWeight: number; // 0 = free, 1 = pro, 2 = max
  hasVipBadge: boolean;
  hasMapPin: boolean;
  aiAutofillLimit: number;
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
    weeklyViewsLimit: null,
    isVerified: false,
    canAddSocialLink: false,
    hasCardStats: false,
    hasHomeVisitBadge: false,
    priorityWeight: 0,
    hasVipBadge: false,
    hasMapPin: false,
    aiAutofillLimit: 2,
    features: [
      "До 2 объявлений и 1 услуги (до 3 фото)",
      "2 бесплатных ИИ-заполнения объявлений по фото",
      "Безлимитные просмотры деталей объявлений",
      "Удаление карточек без сброса лимита",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceLabel: "800 с / мес",
    maxAds: null,
    maxServices: null,
    maxTotalListings: 25,
    maxPhotos: 8,
    canEditOrDelete: true,
    weeklyViewsLimit: null,
    isVerified: true,
    canAddSocialLink: true,
    hasCardStats: true,
    hasHomeVisitBadge: true,
    priorityWeight: 1,
    hasVipBadge: false,
    hasMapPin: false,
    aiAutofillLimit: 30,
    features: [
      "До 25 публикаций (объявления и услуги, до 8 фото)",
      "ИИ-заполнение объявлений по фото (30/мес)",
      "Статус «Проверен» и ссылка на Instagram",
      "Личный кабинет аналитики: просмотры каждого объявления, клики в контакты, CTR и график за 7 дней",
      "Бейдж «Выезд на дом» для услуг и приоритет в поиске",
      "Автоподнятие 1 раз в 3 дня, редактирование и архив",
    ],
  },
  max: {
    id: "max",
    name: "Max",
    priceLabel: "1200 с / мес",
    maxAds: null,
    maxServices: null,
    maxTotalListings: null,
    maxPhotos: 8,
    canEditOrDelete: true,
    weeklyViewsLimit: null,
    isVerified: true,
    canAddSocialLink: true,
    hasCardStats: true,
    hasHomeVisitBadge: true,
    priorityWeight: 2,
    hasVipBadge: true,
    hasMapPin: true,
    aiAutofillLimit: 150,
    features: [
      "Безлимитные публикации (до 8 фото)",
      "ИИ-заполнение объявлений по фото (150/мес)",
      "Всё из Pro + закрепление в топе («Рекомендуем»)",
      "Точка клиники / магазина на карте Бишкека",
      "Ежедневное автоподнятие и витрина магазина",
      "1 рекламный пост в соцсетях Kido Desk в месяц",
    ],
  },
};

export function getPlanConfig(plan?: string | null): PlanConfig {
  if (plan === "pro") return PLAN_CONFIGS.pro;
  if (plan === "max") return PLAN_CONFIGS.max;
  return PLAN_CONFIGS.free;
}
