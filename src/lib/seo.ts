import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Category, ListingType, ListingWithDetails } from "@/types/database";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://kido-desk.com.kg";
export const SITE_NAME = "Kido Desk";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  "https://jviuszguhthelxwvkzkd.supabase.co";
const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp2aXVzemd1aHRoZWx4d3ZremtkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY3NTIxOTEsImV4cCI6MjExMjMyODE5MX0.ww6eGSgYxuYhxh0Z385lfC-3eI6STMcVSXaWMumvJmY";

export const PUBLIC_LISTING_SELECT = `
  id, user_id, category_id, type, title, description, price, currency, location, contact_type, images, status, home_visit, age_group, gender, trust_tags, views_count, contact_clicks, created_at, updated_at,
  category:categories(id, slug, name, icon),
  author:profiles(id, full_name, avatar_url, city, instagram_url, address_2gis, plan)
`;

export function createPublicSupabaseClient() {
  return createSupabaseClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

export interface SeoCategory extends Category {
  seoTitle: string;
  seoDescription: string;
}

export const SEO_CATEGORIES: SeoCategory[] = [
  {
    id: 1,
    slug: "kids-clothes",
    name: "Детская одежда",
    type: "ad",
    icon: "shirt",
    sort_order: 1,
    seoTitle: "Детская одежда в Бишкеке — купить б/у и новую",
    seoDescription:
      "Объявления о продаже и обмене детской одежды в Бишкеке на Kido Desk. Комбинезоны, обувь, куртки и вещи для малышей от родителей.",
  },
  {
    id: 2,
    slug: "strollers",
    name: "Коляски и автокресла",
    type: "ad",
    icon: "baby",
    sort_order: 2,
    seoTitle: "Коляски и автокресла в Бишкеке — купить б/у и новые",
    seoDescription:
      "Детские прогулочные коляски, коляски 2 в 1, 3 в 1 и автокресла в Бишкеке по выгодным ценам напрямую у родителей.",
  },
  {
    id: 3,
    slug: "diapers-care",
    name: "Подгузники и уход",
    type: "ad",
    icon: "sparkles",
    sort_order: 3,
    seoTitle: "Подгузники и детский уход в Бишкеке",
    seoDescription:
      "Подгузники, трусики, средства гигиены и ухода за малышом в Бишкеке — выгодные предложения родителей на Kido Desk.",
  },
  {
    id: 4,
    slug: "toys-books",
    name: "Игрушки и книги",
    type: "ad",
    icon: "blocks",
    sort_order: 4,
    seoTitle: "Детские игрушки и книги в Бишкеке",
    seoDescription:
      "Развивающие игрушки, конструкторы, детские книги и настольные игры в Бишкеке — купить или обменять на Kido Desk.",
  },
  {
    id: 5,
    slug: "kids-furniture",
    name: "Детская мебель",
    type: "ad",
    icon: "bed",
    sort_order: 5,
    seoTitle: "Детская мебель, кроватки и стульчики в Бишкеке",
    seoDescription:
      "Детские кроватки, манежи, стульчики для кормления, комоды и пеленальные столики в Бишкеке.",
  },
  {
    id: 6,
    slug: "feeding",
    name: "Питание и кормление",
    type: "ad",
    icon: "utensils",
    sort_order: 6,
    seoTitle: "Питание и товары для кормления детей в Бишкеке",
    seoDescription:
      "Молокоотсосы, бутылочки, стерилизаторы, посуда и детское питание в Бишкеке на Kido Desk.",
  },
  {
    id: 7,
    slug: "free-giveaway",
    name: "Отдам даром",
    type: "ad",
    icon: "gift",
    sort_order: 7,
    seoTitle: "Отдам даром детские вещи в Бишкеке",
    seoDescription:
      "Бесплатные детские вещи, одежда, игрушки и мебель в Бишкеке — раздел «Отдам даром» для родителей на Kido Desk.",
  },
  {
    id: 8,
    slug: "other-ads",
    name: "Другое",
    type: "ad",
    icon: "package",
    sort_order: 8,
    seoTitle: "Детские товары в Бишкеке — разные объявления",
    seoDescription:
      "Полезные товары для детей, мам и будущих родителей в Бишкеке на доске объявлений Kido Desk.",
  },
  {
    id: 9,
    slug: "pediatrician",
    name: "Педиатр и врачи",
    type: "service",
    icon: "stethoscope",
    sort_order: 1,
    seoTitle: "Педиатры и детские врачи в Бишкеке",
    seoDescription:
      "Проверенные педиатры и детские специалисты в Бишкеке — анкеты, описания услуг и прямая связь в WhatsApp на Kido Desk.",
  },
  {
    id: 10,
    slug: "nanny",
    name: "Няня и присмотр",
    type: "service",
    icon: "heart",
    sort_order: 2,
    seoTitle: "Няни и присмотр за детьми в Бишкеке",
    seoDescription:
      "Найти няню, бебиситтера или помощницу по уходу за ребёнком в Бишкеке напрямую без посредников на Kido Desk.",
  },
  {
    id: 11,
    slug: "kids-massage",
    name: "Детский массаж",
    type: "service",
    icon: "hand-heart",
    sort_order: 3,
    seoTitle: "Детский массаж в Бишкеке — специалисты с выездом",
    seoDescription:
      "Специалисты по детскому оздоровительному и грудничковому массажу в Бишкеке с прямыми контактами на Kido Desk.",
  },
  {
    id: 12,
    slug: "speech-dev",
    name: "Логопед и развитие",
    type: "service",
    icon: "graduation-cap",
    sort_order: 4,
    seoTitle: "Логопеды и раннее развитие детей в Бишкеке",
    seoDescription:
      "Детские логопеды, дефектологи, подготовка к школе и развивающие занятия в Бишкеке на Kido Desk.",
  },
  {
    id: 13,
    slug: "photo",
    name: "Фотосессия",
    type: "service",
    icon: "camera",
    sort_order: 5,
    seoTitle: "Детская и семейная фотосессия в Бишкеке",
    seoDescription:
      "Фотографы новорождённых (newborn), детские и семейные фотосессии в Бишкеке на Kido Desk.",
  },
  {
    id: 14,
    slug: "party",
    name: "Аниматоры и праздники",
    type: "service",
    icon: "party-popper",
    sort_order: 6,
    seoTitle: "Аниматоры и детские праздники в Бишкеке",
    seoDescription:
      "Аниматоры, шоу-программы и организация детских дней рождения в Бишкеке на Kido Desk.",
  },
  {
    id: 15,
    slug: "other-services",
    name: "Другие услуги",
    type: "service",
    icon: "briefcase",
    sort_order: 7,
    seoTitle: "Услуги для детей и родителей в Бишкеке",
    seoDescription:
      "Частные специалисты и услуги для детей и семей в Бишкеке с прямым выходом на WhatsApp.",
  },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizePublicListing(row: Record<string, any>): ListingWithDetails {
  const rawCategory = Array.isArray(row.category)
    ? row.category[0] ?? null
    : row.category ?? null;
  const rawAuthor = Array.isArray(row.author)
    ? row.author[0] ?? null
    : row.author ?? null;

  return {
    id: String(row.id),
    user_id: String(row.user_id),
    category_id: Number(row.category_id),
    type: (row.type as ListingType) ?? "ad",
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    currency: String(row.currency ?? "KGS"),
    location: row.location ?? null,
    contact_phone: row.contact_phone ?? null,
    contact_type: row.contact_type === "phone" ? "phone" : "whatsapp",
    images: Array.isArray(row.images) ? row.images : [],
    status: row.status ?? "active",
    home_visit: Boolean(row.home_visit),
    age_group: typeof row.age_group === "string" ? row.age_group : null,
    gender: row.gender === "boy" || row.gender === "girl" ? row.gender : "any",
    trust_tags: Array.isArray(row.trust_tags)
      ? row.trust_tags.filter((t): t is string => typeof t === "string")
      : [],
    views_count: Number(row.views_count ?? 0),
    contact_clicks: Number(row.contact_clicks ?? 0),
    created_at: String(row.created_at ?? ""),
    updated_at: String(row.updated_at ?? ""),
    category: rawCategory
      ? {
          id: Number(rawCategory.id),
          slug: String(rawCategory.slug),
          name: String(rawCategory.name),
          icon: String(rawCategory.icon ?? ""),
        }
      : null,
    author: rawAuthor
      ? {
          id: String(rawAuthor.id),
          full_name: rawAuthor.full_name ?? null,
          avatar_url: rawAuthor.avatar_url ?? null,
          phone: rawAuthor.phone ?? null,
          city: rawAuthor.city ?? null,
          instagram_url: rawAuthor.instagram_url ?? null,
          address_2gis: rawAuthor.address_2gis ?? null,
          plan: rawAuthor.plan,
        }
      : null,
  };
}

export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export async function getPublicInitialBoardData(): Promise<{
  listings: ListingWithDetails[];
  categories: Category[];
}> {
  const fallbackCategories: Category[] = SEO_CATEGORIES.filter(
    (c) => c.type === "ad"
  ).map(({ seoTitle: _t, seoDescription: _d, ...cat }) => cat);

  try {
    const supabase = createPublicSupabaseClient();
    const [listingsRes, categoriesRes] = await Promise.all([
      supabase
        .from("listings")
        .select(PUBLIC_LISTING_SELECT)
        .eq("status", "active")
        .eq("type", "ad")
        .order("created_at", { ascending: false })
        .limit(40),
      supabase
        .from("categories")
        .select("id, slug, name, type, icon, sort_order")
        .eq("type", "ad")
        .order("sort_order", { ascending: true }),
    ]);

    const listings = Array.isArray(listingsRes.data)
      ? listingsRes.data.map(normalizePublicListing)
      : [];
    const categories =
      Array.isArray(categoriesRes.data) && categoriesRes.data.length > 0
        ? (categoriesRes.data as Category[])
        : fallbackCategories;

    return { listings, categories };
  } catch {
    return { listings: [], categories: fallbackCategories };
  }
}

export async function getPublicListingById(
  id: string
): Promise<ListingWithDetails | null> {
  try {
    const supabase = createPublicSupabaseClient();
    const { data, error } = await supabase
      .from("listings")
      .select(PUBLIC_LISTING_SELECT)
      .eq("id", id)
      .eq("status", "active")
      .maybeSingle();

    if (error || !data) return null;
    return normalizePublicListing(data);
  } catch {
    return null;
  }
}

export async function getPublicCategoryData(slug: string): Promise<{
  category: SeoCategory | null;
  listings: ListingWithDetails[];
}> {
  const seoCat = SEO_CATEGORIES.find((c) => c.slug === slug) ?? null;
  if (!seoCat) {
    return { category: null, listings: [] };
  }

  try {
    const supabase = createPublicSupabaseClient();
    const { data: dbCat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    const targetCategoryId = dbCat?.id ? Number(dbCat.id) : seoCat.id;

    const { data: listingsData } = await supabase
      .from("listings")
      .select(PUBLIC_LISTING_SELECT)
      .eq("category_id", targetCategoryId)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(40);

    const listings = Array.isArray(listingsData)
      ? listingsData.map(normalizePublicListing)
      : [];

    return {
      category: { ...seoCat, id: targetCategoryId },
      listings,
    };
  } catch {
    return { category: seoCat, listings: [] };
  }
}
