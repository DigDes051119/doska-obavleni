import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getPlanConfig } from "@/lib/plans";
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

const INNER_LISTING_SELECT = `
  id, user_id, category_id, type, title, description, price, currency, location, contact_type, images, status, home_visit, age_group, gender, trust_tags, views_count, contact_clicks, created_at, updated_at,
  category:categories(id, slug, name, icon),
  author:profiles!inner(id, full_name, avatar_url, city, instagram_url, address_2gis, plan)
`;

export interface CatalogCounts {
  used: number;
  stores: number;
  clinics: number;
  services: number;
}

export interface CategoryCountsByCatalog {
  used: Record<number, number>;
  stores: Record<number, number>;
  services: Record<number, number>;
}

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
    seoTitle: "Детские вещи и одежда в Бишкеке — купить б/у и новую",
    seoDescription:
      "Детские вещи в Бишкеке на Kido Desk: купить, продать или обменять детскую одежду б/у и новую. Комбинезоны, обувь, куртки и пакеты вещей напрямую от родителей.",
  },
  {
    id: 2,
    slug: "strollers",
    name: "Коляски и автокресла",
    type: "ad",
    icon: "baby",
    sort_order: 2,
    seoTitle: "Детские коляски и автокресла в Бишкеке — купить б/у и новые",
    seoDescription:
      "Детские прогулочные коляски, коляски 2 в 1, 3 в 1 и автокресла в Бишкеке по выгодным ценам напрямую у родителей и магазинов.",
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
    id: 16,
    slug: "for-moms",
    name: "Для мам",
    type: "ad",
    icon: "heart",
    sort_order: 7,
    seoTitle: "Товары для мам и беременных в Бишкеке — купить на Kido Desk",
    seoDescription:
      "Одежда для беременных и кормящих, сумки в роддом, бандажи, подушки для беременных, молокоотсосы и товары для мам в Бишкеке от магазинов и родителей.",
  },
  {
    id: 7,
    slug: "free-giveaway",
    name: "Отдам даром",
    type: "ad",
    icon: "gift",
    sort_order: 8,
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
    sort_order: 9,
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
  catalogCounts: CatalogCounts;
  categoryCountsByCatalog: CategoryCountsByCatalog;
}> {
  const fallbackCategories: Category[] = SEO_CATEGORIES.map(
    ({ seoTitle: _t, seoDescription: _d, ...cat }) => cat
  );
  const emptyCounts: CatalogCounts = { used: 0, stores: 0, clinics: 0, services: 0 };
  const emptyCatCounts: CategoryCountsByCatalog = { used: {}, stores: {}, services: {} };

  try {
    const supabase = createPublicSupabaseClient();
    const [countsRes, usedRes, servicesRes, storesRes, categoriesRes] = await Promise.all([
      supabase
        .from("listings")
        .select("type, category_id, author:profiles(plan)")
        .eq("status", "active")
        .limit(3000),
      supabase
        .from("listings")
        .select(INNER_LISTING_SELECT)
        .eq("status", "active")
        .eq("type", "ad")
        .eq("author.plan", "free")
        .order("created_at", { ascending: false })
        .limit(16),
      supabase
        .from("listings")
        .select(PUBLIC_LISTING_SELECT)
        .eq("status", "active")
        .eq("type", "service")
        .order("created_at", { ascending: false })
        .limit(16),
      supabase
        .from("listings")
        .select(INNER_LISTING_SELECT)
        .eq("status", "active")
        .eq("type", "ad")
        .in("author.plan", ["pro", "max"])
        .order("created_at", { ascending: false })
        .limit(36),
      supabase
        .from("categories")
        .select("id, slug, name, type, icon, sort_order")
        .order("sort_order", { ascending: true }),
    ]);

    const catalogCounts: CatalogCounts = { ...emptyCounts };
    const categoryCountsByCatalog: CategoryCountsByCatalog = {
      used: {},
      stores: {},
      services: {},
    };

    if (Array.isArray(countsRes.data)) {
      for (const raw of countsRes.data as Array<{
        type?: string;
        category_id?: number;
        author?: { plan?: string | null } | Array<{ plan?: string | null }> | null;
      }>) {
        const plan = Array.isArray(raw.author) ? raw.author[0]?.plan : raw.author?.plan;
        const catId = Number(raw.category_id);
        if (raw.type === "ad") {
          if (plan === "pro" || plan === "max") {
            catalogCounts.stores += 1;
            if (catId) {
              categoryCountsByCatalog.stores[catId] =
                (categoryCountsByCatalog.stores[catId] ?? 0) + 1;
            }
          } else {
            catalogCounts.used += 1;
            if (catId) {
              categoryCountsByCatalog.used[catId] =
                (categoryCountsByCatalog.used[catId] ?? 0) + 1;
            }
          }
        } else if (raw.type === "service") {
          if (catId === 9) {
            catalogCounts.clinics += 1;
          } else {
            catalogCounts.services += 1;
            if (catId) {
              categoryCountsByCatalog.services[catId] =
                (categoryCountsByCatalog.services[catId] ?? 0) + 1;
            }
          }
        }
      }
    }

    const usedListings = Array.isArray(usedRes.data)
      ? usedRes.data.map(normalizePublicListing)
      : [];
    const serviceListings = Array.isArray(servicesRes.data)
      ? servicesRes.data.map(normalizePublicListing)
      : [];
    const rawStoreListings = Array.isArray(storesRes.data)
      ? storesRes.data.map(normalizePublicListing)
      : [];

    // Cap per-store count on initial home showcase so one large store doesn't crowd out others
    const storeCountByUser = new Map<string, number>();
    const balancedStoreListings: ListingWithDetails[] = [];
    for (const item of rawStoreListings) {
      const seen = storeCountByUser.get(item.user_id) ?? 0;
      if (seen >= 12) continue;
      storeCountByUser.set(item.user_id, seen + 1);
      balancedStoreListings.push(item);
    }

    const byId = new Map<string, ListingWithDetails>();
    for (const item of [...balancedStoreListings, ...serviceListings, ...usedListings]) {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }

    const listings = Array.from(byId.values()).sort((a, b) => {
      const pwDiff =
        getPlanConfig(b.author?.plan).priorityWeight -
        getPlanConfig(a.author?.plan).priorityWeight;
      if (pwDiff !== 0) return pwDiff;
      return Date.parse(b.created_at) - Date.parse(a.created_at);
    });

    const categories =
      Array.isArray(categoriesRes.data) && categoriesRes.data.length > 0
        ? (categoriesRes.data as Category[])
        : fallbackCategories;

    return { listings, categories, catalogCounts, categoryCountsByCatalog };
  } catch {
    return {
      listings: [],
      categories: fallbackCategories,
      catalogCounts: emptyCounts,
      categoryCountsByCatalog: emptyCatCounts,
    };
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

export interface SeoFaqItem {
  q: string;
  a: string;
}

export const HOME_FAQS: SeoFaqItem[] = [
  {
    q: "Где купить или продать детские вещи в Бишкеке?",
    a: "На Kido Desk собраны объявления родителей и детских магазинов Бишкека: детская одежда б/у и новая, обувь, коляски, кроватки, игрушки и вещи пакетами без комиссии и посредников.",
  },
  {
    q: "Можно ли подобрать детские вещи по возрасту и росту ребёнка?",
    a: "Да! Нажмите кнопку «Для моего малыша» на главной странице, укажите возраст, рост или пол ребёнка — и лента автоматически отфильтрует подходящую одежду, обувь и товары.",
  },
  {
    q: "Есть ли раздел «Отдам даром» для детских вещей в Бишкеке?",
    a: "Да, в категории «Отдам даром» родители Бишкека бесплатно отдают одежду, игрушки, коляски и вещи для новорождённых. Можно включить «Радар товара», чтобы получать уведомления о новых находках.",
  },
  {
    q: "Как найти проверенного педиатра, няню или детский массаж в Бишкеке?",
    a: "Переключитесь на вкладку «Услуги» — там размещены педиатры, няни, специалисты по детскому массажу с выездом на дом, логопеды и фотографы с прямой связью в WhatsApp.",
  },
  {
    q: "Как работает карта чистого воздуха и парков Бишкека?",
    a: "В разделе «Карта» в реальном времени показывается качество воздуха (AQI / PM2.5) по районам Бишкека и парки для прогулок с коляской, чтобы родители могли безопасно планировать выход с детьми.",
  },
];

export interface SeoLanding {
  slug: string;
  shortTitle: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  introText: string;
  seoBody: string;
  faqs: SeoFaqItem[];
  type: ListingType;
  categoryIds?: number[];
  ageGroups?: string[];
}

export const SEO_LANDINGS: SeoLanding[] = [
  {
    slug: "detskie-veshchi",
    shortTitle: "Детские вещи Бишкек",
    h1: "Детские вещи в Бишкеке — купить, продать и отдать даром",
    seoTitle: "Детские вещи в Бишкеке — купить б/у и новые, пакеты вещей",
    seoDescription:
      "Детские вещи в Бишкеке на Kido Desk: одежда, обувь, коляски, игрушки и товары для малышей напрямую от мам и детских магазинов. Без комиссии, с фильтром по возрасту и росту.",
    introText:
      "Свежие объявления о продаже, обмене и бесплатной передаче детских вещей в Бишкеке — напрямую от родителей и локальных магазинов.",
    seoBody:
      "Kido Desk создан специально для родителей Бишкека, чтобы находить качественные детские вещи быстро и безопасно. В каждом объявлении можно указать возраст или рост ребёнка, а также отметить чек-лист доверия: новое с биркой, без пятен, постирано детским средством или пакетом вещей.",
    faqs: [
      {
        q: "Какие детские вещи можно найти на Kido Desk в Бишкеке?",
        a: "В каталоге представлены детская одежда и обувь от 0 до 14 лет, вещи для новорождённых, коляски, автокресла, кроватки, подгузники, развивающие игрушки и бесплатные подборки «Отдам даром».",
      },
      {
        q: "Есть ли комиссия при покупке или продаже?",
        a: "Нет, все сделки проходят напрямую между родителями или магазином через WhatsApp или телефон без комиссии площадки.",
      },
    ],
    type: "ad",
  },
  {
    slug: "detskaya-odezhda-bu",
    shortTitle: "Детская одежда б/у",
    h1: "Детская одежда б/у и новая в Бишкеке",
    seoTitle: "Детская одежда б/у и новая в Бишкеке — купить выгодно",
    seoDescription:
      "Купить детскую одежду б/у и новую в Бишкеке: зимние комбинезоны, куртки, платья, боди, обувь и пакеты вещей от родителей.",
    introText:
      "Комбинезоны, куртки, платья, костюмы и наборы одежды для мальчиков и девочек — с фильтром по размеру и чек-листом состояния.",
    seoBody:
      "Дети быстро вырастают из вещей, поэтому на Kido Desk легко купить одежду в отличном состоянии или продать вещи, которые стали малы. Используйте профиль ребёнка, чтобы сразу видеть объявления нужного роста, и сохраняйте понравившиеся варианты в «Избранное», чтобы согласовать покупку в WhatsApp.",
    faqs: [
      {
        q: "Как убедиться, что б/у детская одежда в хорошем состоянии?",
        a: "Продавцы отмечают чек-лист доверия: «Новое с биркой», «Как новое», «Без пятен и дефектов», «Постирано детским средством», «Дом без животных».",
      },
    ],
    type: "ad",
    categoryIds: [1],
  },
  {
    slug: "dlya-novorozhdennyh",
    shortTitle: "Для новорождённых",
    h1: "Вещи и товары для новорождённых в Бишкеке",
    seoTitle: "Вещи для новорождённых в Бишкеке — одежда, коляски, кроватки",
    seoDescription:
      "Всё для новорождённых в Бишкеке: конверты на выписку, боди 50–68 см, коляски-люльки, кроватки, коконы, молокоотсосы и подгузники.",
    introText:
      "Подборка вещей, одежды, мебели и товаров по уходу для малышей 0–6 месяцев от родителей и магазинов Бишкека.",
    seoBody:
      "Соберите приданое малышу без переплаты: на Kido Desk родители из Бишкека продают и отдают вещи первых месяцев жизни — часто пакетом на 0–3 и 3–6 месяцев. Можно также включить «Радар товара», чтобы первым узнавать о новых колясках или кроватках.",
    faqs: [
      {
        q: "Что обычно продают пакетом для новорождённых?",
        a: "Чаще всего это наборы боди, слипов, ползунков, шапочек и пелёнок на 56–68 см в отличном состоянии после одного ребёнка.",
      },
    ],
    type: "ad",
    categoryIds: [1, 2, 3, 5, 6],
    ageGroups: ["0-3m", "3-6m"],
  },
  {
    slug: "kolyaski-bu",
    shortTitle: "Коляски б/у Бишкек",
    h1: "Детские коляски б/у и новые в Бишкеке",
    seoTitle: "Купить коляску б/у и новую в Бишкеке — 2 в 1, 3 в 1, прогулочные",
    seoDescription:
      "Детские коляски и автокресла в Бишкеке: прогулочные, трансформеры, коляски 2 в 1 и 3 в 1 напрямую от родителей и магазинов.",
    introText:
      "Прогулочные коляски, люльки 2 в 1 и 3 в 1, автокресла и автолюльки в Бишкеке с прямыми контактами продавцов.",
    seoBody:
      "Если нужной модели коляски пока нет в наличии, нажмите «Радар товара», укажите запрос (например, «прогулочная коляска» и максимальную цену) — мы пришлём уведомление сразу после публикации подходящего объявления.",
    faqs: [
      {
        q: "Как согласовать выбор коляски с мужем или родными?",
        a: "Добавьте понравившиеся коляски сердечком в «Избранное» и нажмите «Отправить в WhatsApp» — вся подборка откроется одной удобной ссылкой.",
      },
    ],
    type: "ad",
    categoryIds: [2],
  },
  {
    slug: "detskie-igrushki",
    shortTitle: "Детские игрушки",
    h1: "Детские игрушки и развивающие книги в Бишкеке",
    seoTitle: "Детские игрушки и книги в Бишкеке — купить или обменять",
    seoDescription:
      "Развивающие игрушки, конструкторы, самокаты, коляски для кукол и детские книги в Бишкеке на Kido Desk.",
    introText:
      "Игрушки по возрасту, развивающие наборы, конструкторы и книги для детей в Бишкеке.",
    seoBody:
      "Обновляйте полку игрушек экологично и выгодно: на Kido Desk можно купить, продать или обменять игрушки, из которых ребёнок уже вырос, напрямую с другими родителями города.",
    faqs: [
      {
        q: "Можно ли обменять игрушки на Kido Desk?",
        a: "Да, ищите карточки с отметкой «Обмен» или сами отметьте «Готов(а) к обмену» при публикации объявления.",
      },
    ],
    type: "ad",
    categoryIds: [4],
  },
  {
    slug: "otdam-darom-deti",
    shortTitle: "Отдам даром",
    h1: "Отдам даром детские вещи в Бишкеке",
    seoTitle: "Отдам даром детские вещи в Бишкеке бесплатно",
    seoDescription:
      "Бесплатные детские вещи в Бишкеке: одежда, игрушки, обувь, коляски и вещи для новорождённых от родителей в разделе «Отдам даром».",
    introText:
      "Родители Бишкека бесплатно отдают детские вещи, одежду и игрушки в добрые руки.",
    seoBody:
      "Вещи в разделе «Отдам даром» разбирают очень быстро. Рекомендуем включить Push-уведомления и «Радар товара» в профиле, чтобы первыми узнавать о новых бесплатных предложениях в Бишкеке.",
    faqs: [
      {
        q: "Как первым забирать вещи из «Отдам даром»?",
        a: "Включите Push-уведомления на сайте или в установленном приложении, а также добавьте «Радар товара» на категорию «Отдам даром».",
      },
    ],
    type: "ad",
    categoryIds: [7],
  },
  {
    slug: "detskiy-massazh-na-dom",
    shortTitle: "Детский массаж",
    h1: "Детский массаж в Бишкеке с выездом на дом",
    seoTitle: "Детский массаж в Бишкеке с выездом на дом — специалисты",
    seoDescription:
      "Специалисты по детскому и грудничковому массажу в Бишкеке с выездом на дом. Прямая связь в WhatsApp без посредников.",
    introText:
      "Оздоровительный и профилактический детский массаж в Бишкеке, включая специалистов с выездом к вам домой.",
    seoBody:
      "Выбирайте проверенного массажиста для грудничка или дошкольника в Бишкеке. На Kido Desk вы сразу видите, доступен ли выезд на дом, и можете написать специалисту напрямую в WhatsApp.",
    faqs: [
      {
        q: "Можно ли заказать детский массаж с выездом на дом в Бишкеке?",
        a: "Да, у специалистов с бейджем «Выезд на дом» можно уточнить район и свободное время напрямую в WhatsApp.",
      },
    ],
    type: "service",
    categoryIds: [11],
  },
  {
    slug: "nyanya-pediatr",
    shortTitle: "Няни и педиатры",
    h1: "Няни и педиатры в Бишкеке — проверенные специалисты",
    seoTitle: "Няня и педиатр в Бишкеке — найти напрямую в WhatsApp",
    seoDescription:
      "Проверенные педиатры, детские врачи и няни в Бишкеке. Анкеты специалистов, выезд на дом и прямая связь в WhatsApp.",
    introText:
      "Детские врачи, педиатры, няни и помощницы по уходу за ребёнком в Бишкеке без агентских комиссий.",
    seoBody:
      "Ищете няню на несколько часов или педиатра с выездом в Бишкеке? На Kido Desk собраны прямые анкеты специалистов, с которыми можно связаться в один клик после авторизации.",
    faqs: [
      {
        q: "Есть ли комиссия при поиске няни или педиатра?",
        a: "Нет, родители общаются со специалистами напрямую по телефону или в WhatsApp.",
      },
    ],
    type: "service",
    categoryIds: [9, 10],
  },
];

export async function getPublicLandingData(slug: string): Promise<{
  landing: SeoLanding | null;
  listings: ListingWithDetails[];
}> {
  const landing = SEO_LANDINGS.find((l) => l.slug === slug) ?? null;
  if (!landing) {
    return { landing: null, listings: [] };
  }

  try {
    const supabase = createPublicSupabaseClient();
    let query = supabase
      .from("listings")
      .select(PUBLIC_LISTING_SELECT)
      .eq("status", "active")
      .eq("type", landing.type)
      .order("created_at", { ascending: false })
      .limit(40);

    if (landing.categoryIds && landing.categoryIds.length > 0) {
      query = query.in("category_id", landing.categoryIds);
    }

    const { data } = await query;
    let listings = Array.isArray(data)
      ? data.map(normalizePublicListing)
      : [];

    if (landing.ageGroups && landing.ageGroups.length > 0) {
      const filteredByAge = listings.filter(
        (item) =>
          !item.age_group ||
          item.age_group === "all" ||
          landing.ageGroups!.includes(item.age_group)
      );
      if (filteredByAge.length >= 2) {
        listings = filteredByAge;
      }
    }

    // Fallback to general active listings of same type if too few matches
    if (listings.length < 2 && landing.categoryIds && landing.categoryIds.length > 0) {
      const { data: fallbackData } = await supabase
        .from("listings")
        .select(PUBLIC_LISTING_SELECT)
        .eq("status", "active")
        .eq("type", landing.type)
        .order("created_at", { ascending: false })
        .limit(20);
      if (Array.isArray(fallbackData)) {
        const existingIds = new Set(listings.map((l) => l.id));
        const extra = fallbackData
          .map(normalizePublicListing)
          .filter((l) => !existingIds.has(l.id));
        listings = [...listings, ...extra];
      }
    }

    return { landing, listings };
  } catch {
    return { landing, listings: [] };
  }
}

export function buildProductOfferJsonLd(
  listing: ListingWithDetails,
  listingUrl: string
) {
  const currencyCode = listing.currency === "USD" ? "USD" : "KGS";
  const validUntil = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const isNew = Boolean(listing.trust_tags?.includes("new_with_tag"));

  return {
    "@type": "Offer",
    url: listingUrl,
    priceCurrency: currencyCode,
    price: listing.price !== null && listing.price !== undefined ? listing.price : 0,
    priceValidUntil: validUntil,
    availability: "https://schema.org/InStock",
    itemCondition: isNew
      ? "https://schema.org/NewCondition"
      : "https://schema.org/UsedCondition",
    areaServed: listing.location || "Бишкек",
    seller: {
      "@type": listing.author?.plan === "max" || listing.author?.plan === "pro"
        ? "Organization"
        : "Person",
      name: listing.author?.full_name || "Продавец Kido Desk",
    },
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: "KG",
      },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: {
          "@type": "QuantitativeValue",
          minValue: 0,
          maxValue: 1,
          unitCode: "DAY",
        },
        transitTime: {
          "@type": "QuantitativeValue",
          minValue: 0,
          maxValue: 2,
          unitCode: "DAY",
        },
      },
    },
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "KG",
      returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted",
    },
  };
}

export function buildRichItemListJsonLd(
  name: string,
  listings: ListingWithDetails[]
) {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: listings.length,
    itemListElement: listings.map((item, idx) => {
      const url = `${SITE_URL}/listings/${item.id}`;
      const imageList =
        item.images && item.images.length > 0
          ? item.images
          : [`${SITE_URL}/og-image.png`];

      return {
        "@type": "ListItem",
        position: idx + 1,
        url,
        name: item.title,
        item:
          item.type === "ad"
            ? {
                "@type": "Product",
                name: item.title,
                image: imageList,
                url,
                offers: buildProductOfferJsonLd(item, url),
              }
            : {
                "@type": "Service",
                name: item.title,
                image: imageList,
                url,
                areaServed: item.location || "Бишкек",
              },
      };
    }),
  };
}

export function buildFaqPageJsonLd(faqs: SeoFaqItem[]) {
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.a,
      },
    })),
  };
}
