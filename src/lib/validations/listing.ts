import { z } from "zod";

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
      return (
        parsed.protocol === "https:" &&
        parsed.hostname === SUPABASE_HOST &&
        parsed.pathname.startsWith("/storage/v1/object/public/listing-images/")
      );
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
      return (
        parsed.protocol === "https:" &&
        ((parsed.hostname === SUPABASE_HOST &&
          parsed.pathname.startsWith(
            "/storage/v1/object/public/listing-images/"
          )) ||
          parsed.hostname === "lh3.googleusercontent.com")
      );
    } catch {
      return false;
    }
  }, "Недопустимый источник аватара");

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
});

export const updateListingSchema = createListingSchema.partial();

export const listingsQuerySchema = z.object({
  type: listingTypeSchema.optional(),
  q: z.string().trim().max(100).optional(),
  category_id: z.coerce.number().int().positive().optional(),
  minPrice: z.coerce.number().nonnegative().optional(),
  maxPrice: z.coerce.number().nonnegative().optional(),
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
});
