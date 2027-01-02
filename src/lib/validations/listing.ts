import { z } from "zod";
import { R2_PUBLIC_HOST } from "@/lib/storage/r2";

const SUPABASE_HOST = new URL(
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://jviuszguhthelxwvkzkd.supabase.co"
).hostname;

export const uuidSchema = z.string().uuid("Некорректный идентификатор");
export const listingTypeSchema = z.enum(["ad", "service"]);
export const listingStatusSchema = z.enum(["active", "archived", "draft"]);

const phoneSchema = z
  .string()
  .trim()
  .max(30)
  .transform((v) => (v === "" ? null : v))
  .refine(
    (v) => v === null || /^\+?[0-9\s\-()]{6,25}$/.test(v),
    "Некорректный формат телефона"
  )
  .nullable()
  .optional();

const listingImageUrlSchema = z
  .string()
  .url("Некорректный URL изображения")
  .refine((val) => {
    try {
      const parsed = new URL(val);
      const isSupabase =
        parsed.hostname === SUPABASE_HOST &&
        parsed.pathname.startsWith("/storage/v1/object/public/listing-images/");
      const isR2 =
        parsed.hostname === R2_PUBLIC_HOST && parsed.pathname.length > 1;
      return parsed.protocol === "https:" && (isSupabase || isR2);
    } catch {
      return false;
    }
  }, "Изображение должно быть загружено в хранилище приложения");

const avatarUrlSchema = z
  .string()
  .url("Некорректный URL аватара")
  .refine((val) => {
    try {
      const parsed = new URL(val);
      const isSupabase =
        parsed.hostname === SUPABASE_HOST &&
        parsed.pathname.startsWith("/storage/v1/object/public/listing-images/");
      const isR2 =
        parsed.hostname === R2_PUBLIC_HOST && parsed.pathname.length > 1;
      return (
        parsed.protocol === "https:" &&
        (isSupabase ||
          isR2 ||
          parsed.hostname === "lh3.googleusercontent.com")
      );
    } catch {
      return false;
    }
  }, "Недопустимый источник аватара");

export const ageGroupSchema = z.enum([
  "0-3m",
  "3-6m",
  "6-12m",
  "1-2y",
  "2-4y",
  "4-7y",
  "7-14y",
  "all",
]);

export const genderSchema = z.enum(["any", "boy", "girl"]);

export const trustTagSchema = z.enum([
  "new_with_tag",
  "like_new",
  "no_stains",
  "hypo_washed",
  "pet_smoke_free",
  "bundle_deal",
  "barter_ok",
]);

export const childProfileSchema = z.object({
  name: z.string().trim().max(40).nullable().optional(),
  ageGroup: z.enum(["0-3m", "3-6m", "6-12m", "1-2y", "2-4y", "4-7y", "7-14y"]),
  gender: genderSchema.default("any"),
  heightCm: z.number().min(40).max(180).nullable().optional(),
});

export const createListingSchema = z.object({
  type: listingTypeSchema,
  category_id: z.number().int().positive("Выберите категорию"),
  title: z
    .string()
    .trim()
    .min(3, "Заголовок должен быть не менее 3 символов")
    .max(120, "Заголовок не должен превышать 120 символов"),
  description: z
    .string()
    .trim()
    .min(10, "Описание должно быть не менее 10 символов")
    .max(3000, "Описание не должно превышать 3000 символов"),
  price: z
    .number()
    .nonnegative("Цена не может быть отрицательной")
    .nullable()
    .optional(),
  currency: z.enum(["KGS", "USD"]).default("KGS"),
  location: z.string().trim().max(120).nullable().optional(),
  contact_phone: phoneSchema,
  contact_type: z.enum(["phone", "whatsapp"]).default("phone"),
  images: z
    .array(listingImageUrlSchema)
    .max(8, "Максимум 8 фотографий")
    .default([]),
  status: listingStatusSchema.default("active"),
  home_visit: z.boolean().optional().default(false),
  age_group: ageGroupSchema.nullable().optional(),
  gender: genderSchema.optional().default("any"),
  trust_tags: z.array(trustTagSchema).max(7).optional().default([]),
});

export const updateListingSchema = createListingSchema.partial();

export const listingsQuerySchema = z.object({
  type: listingTypeSchema.optional(),
  catalog: z.enum(["used", "stores", "clinics", "services"]).optional(),
  q: z.string().trim().max(100).optional(),
  category_id: z.coerce.number().int().positive().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
  age_group: ageGroupSchema.optional(),
  gender: genderSchema.optional(),
  ids: z.string().trim().max(1500).optional(),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(1).max(100).optional(),
  phone: phoneSchema,
  city: z.string().trim().max(80).nullable().optional(),
  instagram_url: z.string().trim().max(160).nullable().optional(),
  address_2gis: z.string().trim().max(250).nullable().optional(),
  avatar_url: avatarUrlSchema.nullable().optional(),
  child_profile: childProfileSchema.nullable().optional(),
});
