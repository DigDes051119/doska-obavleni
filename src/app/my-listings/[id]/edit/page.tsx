"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ImagePlus, Trash2, Loader2 } from "lucide-react";
import { convertToWebp } from "@/lib/image/toWebp";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import { LimitReachedModal } from "@/components/profile/LimitReachedModal";
import { ListingAttributesPicker } from "@/components/my-listings/ListingAttributesPicker";
import { AiAutofillButton } from "@/components/my-listings/AiAutofillButton";
import type { AgeGroupId, ChildGender } from "@/lib/listing-features";
import type {
  Category,
  ListingType,
} from "@/types/database";

const FALLBACK_CATEGORIES: Record<ListingType, Category[]> = {
  ad: [
    { id: 1, slug: "kids-clothes", name: "Детская одежда", type: "ad", icon: "shirt", sort_order: 1 },
    { id: 2, slug: "strollers", name: "Коляски и автокресла", type: "ad", icon: "baby", sort_order: 2 },
    { id: 3, slug: "diapers-care", name: "Подгузники и уход", type: "ad", icon: "sparkles", sort_order: 3 },
    { id: 4, slug: "toys-books", name: "Игрушки и книги", type: "ad", icon: "blocks", sort_order: 4 },
    { id: 5, slug: "kids-furniture", name: "Детская мебель", type: "ad", icon: "bed", sort_order: 5 },
    { id: 6, slug: "feeding", name: "Питание и кормление", type: "ad", icon: "utensils", sort_order: 6 },
    { id: 16, slug: "for-moms", name: "Для мам", type: "ad", icon: "heart", sort_order: 7 },
    { id: 7, slug: "free-giveaway", name: "Отдам даром", type: "ad", icon: "gift", sort_order: 8 },
    { id: 8, slug: "other-ads", name: "Другое", type: "ad", icon: "package", sort_order: 9 },
  ],
  service: [
    { id: 9, slug: "pediatrician", name: "Педиатр и врачи", type: "service", icon: "stethoscope", sort_order: 1 },
    { id: 10, slug: "nanny", name: "Няня и присмотр", type: "service", icon: "heart", sort_order: 2 },
    { id: 11, slug: "kids-massage", name: "Детский массаж", type: "service", icon: "hand-heart", sort_order: 3 },
    { id: 12, slug: "speech-dev", name: "Логопед и развитие", type: "service", icon: "graduation-cap", sort_order: 4 },
    { id: 13, slug: "photo", name: "Фотосессия", type: "service", icon: "camera", sort_order: 5 },
    { id: 14, slug: "party", name: "Аниматоры и праздники", type: "service", icon: "party-popper", sort_order: 6 },
    { id: 15, slug: "other-services", name: "Другие услуги", type: "service", icon: "briefcase", sort_order: 7 },
  ],
};

export default function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [type, setType] = useState<ListingType>("ad");
  const [categories, setCategories] = useState<Category[]>(FALLBACK_CATEGORIES.ad);
  const [categoryId, setCategoryId] = useState<number>(FALLBACK_CATEGORIES.ad[0].id);
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState<"KGS" | "USD">("KGS");
  const [location, setLocation] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactType, setContactType] = useState<"phone" | "whatsapp">("whatsapp");
  const [description, setDescription] = useState("");
  const [homeVisit, setHomeVisit] = useState(false);
  const [ageGroup, setAgeGroup] = useState<AgeGroupId | null>(null);
  const [gender, setGender] = useState<ChildGender>("any");
  const [trustTags, setTrustTags] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function loadListing() {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/listings/${id}`);
        if (!res.ok) {
          if (!cancelled) setError("Не удалось загрузить объявление");
          return;
        }
        const json = await res.json();
        const listing = json.listing;
        if (!listing || cancelled) return;

        const lType: ListingType = listing.type === "service" ? "service" : "ad";
        setType(lType);
        setTitle(listing.title ?? "");
        setPrice(listing.price !== null && listing.price !== undefined ? String(listing.price) : "");
        setCurrency(listing.currency === "USD" ? "USD" : "KGS");
        setLocation(listing.location ?? "");
        setContactPhone(listing.contact_phone ?? "");
        setContactType(listing.contact_type === "phone" ? "phone" : "whatsapp");
        setDescription(listing.description ?? "");
        setHomeVisit(Boolean(listing.home_visit));
        setAgeGroup((listing.age_group as AgeGroupId) ?? null);
        setGender(
          listing.gender === "boy" || listing.gender === "girl"
            ? listing.gender
            : "any"
        );
        setTrustTags(
          Array.isArray(listing.trust_tags) ? listing.trust_tags : []
        );
        setImages(Array.isArray(listing.images) ? listing.images : []);
        if (listing.category_id) {
          setCategoryId(Number(listing.category_id));
        }

        const catRes = await fetch(`/api/categories?type=${lType}`);
        if (catRes.ok) {
          const catJson = await catRes.json();
          const list: Category[] = catJson.categories ?? [];
          if (!cancelled && list.length > 0) {
            setCategories(list);
          } else if (!cancelled) {
            setCategories(FALLBACK_CATEGORIES[lType]);
          }
        } else if (!cancelled) {
          setCategories(FALLBACK_CATEGORIES[lType]);
        }
      } catch {
        if (!cancelled) setError("Ошибка сети при загрузке");
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    loadListing();
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setIsUploading(true);
    setError(null);
    try {
      const uploaded: string[] = [];
      for (const file of files.slice(0, 5 - images.length)) {
        const webpFile = await convertToWebp(file);
        const formData = new FormData();
        formData.append("files", webpFile);
        const res = await fetch("/api/upload", { method: "POST", body: formData });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.urls)) {
            uploaded.push(...json.urls);
          }
        } else {
          const err = await res.json().catch(() => ({}));
          setError(err.error || "Не удалось загрузить фото");
        }
      }
      if (uploaded.length > 0) {
        setImages((prev) => [...prev, ...uploaded].slice(0, 5));
      }
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit() {
    setError(null);
    if (!title.trim()) {
      setError("Введите заголовок");
      return;
    }
    if (!description.trim()) {
      setError("Введите описание");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/listings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category_id: categoryId,
          title: title.trim(),
          description: description.trim(),
          price: price.trim() ? Number(price) : null,
          currency,
          location: location.trim() || null,
          contact_phone: contactPhone.trim() || null,
          contact_type: contactType,
          home_visit: type === "service" ? homeVisit : false,
          age_group: ageGroup,
          gender,
          trust_tags: type === "ad" ? trustTags : [],
          images: images.filter((u) => u.startsWith("http")),
        }),
      });

      if (res.ok) {
        if (typeof window !== "undefined" && window.history.length > 1) {
          router.back();
        } else {
          router.push("/my-listings");
        }
        router.refresh();
      } else if (res.status === 403) {
        const json = await res.json().catch(() => ({}));
        setLimitMessage(
          json.error ||
            "На тарифе Free редактирование недоступно. Перейдите на Pro или Max."
        );
      } else {
        const json = await res.json().catch(() => ({}));
        setError(json.error || "Не удалось сохранить изменения");
      }
    } catch {
      setError("Ошибка сети при сохранении");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#e9f0fb] pb-[48px] max-w-[680px] mx-auto px-[16px] md:px-[24px]">
      <header className="sticky top-0 z-30 -mx-[16px] px-[16px] pt-[16px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md flex items-center gap-[10px]">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Назад"
          className="size-[45px] rounded-full bg-white flex items-center justify-center shadow-[0_2px_10px_rgba(0,30,80,0.06)] active:scale-95 transition-transform"
        >
          <ArrowLeft className="size-[20px] text-[#323232]" strokeWidth={1.85} />
        </button>
        <h1 className="text-[20px] font-semibold text-[#323232]">
          Редактировать
        </h1>
      </header>

      {isLoading ? (
        <div className="flex items-center justify-center py-[80px]">
          <Loader2 className="size-[28px] text-[#007de4] animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-[28px] p-[16px] shadow-[0_2px_12px_rgba(0,30,80,0.04)] flex flex-col gap-[14px]">
          {/* Category */}
          <div>
            <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
              Категория ({type === "ad" ? "Объявление" : "Услуга"})
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className="w-full h-[44px] rounded-[16px] bg-[#f4f7fc] px-[14px] text-[16px] text-[#323232] outline-none"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          {/* Title */}
          <div>
            <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
              Заголовок
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Например: Коляска 2 в 1"
              className="w-full h-[44px] rounded-[16px] bg-[#f4f7fc] px-[14px] text-[16px] text-[#323232] outline-none"
            />
          </div>

          {/* Price & Currency */}
          <div className="flex gap-[8px]">
            <div className="flex-1">
              <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
                Цена
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Договорная"
                className="w-full h-[44px] rounded-[16px] bg-[#f4f7fc] px-[14px] text-[16px] text-[#323232] outline-none"
              />
            </div>
            <div className="w-[110px]">
              <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
                Валюта
              </label>
              <div className="h-[44px] rounded-[16px] bg-[#f4f7fc] p-[4px] flex">
                <button
                  type="button"
                  onClick={() => setCurrency("KGS")}
                  className={`flex-1 rounded-[12px] text-[15px] font-medium transition-colors ${
                    currency === "KGS"
                      ? "bg-[#007de4] text-white"
                      : "text-[#6b7688]"
                  }`}
                >
                  с̲
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("USD")}
                  className={`flex-1 rounded-[12px] text-[15px] font-medium transition-colors ${
                    currency === "USD"
                      ? "bg-[#007de4] text-white"
                      : "text-[#6b7688]"
                  }`}
                >
                  $
                </button>
              </div>
            </div>
          </div>

          {/* Location */}
          <div>
            <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
              Район / город
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Бишкек, Джал"
              className="w-full h-[44px] rounded-[16px] bg-[#f4f7fc] px-[14px] text-[16px] text-[#323232] outline-none"
            />
          </div>

          {/* Contact */}
          <div>
            <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
              Телефон для связи
            </label>
            <div className="flex gap-[8px]">
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+996 700 000 000"
                className="flex-1 h-[44px] rounded-[16px] bg-[#f4f7fc] px-[14px] text-[16px] text-[#323232] outline-none"
              />
              <div className="h-[44px] rounded-[16px] bg-[#f4f7fc] p-[4px] flex shrink-0">
                <button
                  type="button"
                  onClick={() => setContactType("whatsapp")}
                  className={`px-[10px] rounded-[12px] text-[14px] font-medium ${
                    contactType === "whatsapp"
                      ? "bg-[#25D366] text-white"
                      : "text-[#6b7688]"
                  }`}
                >
                  WA
                </button>
                <button
                  type="button"
                  onClick={() => setContactType("phone")}
                  className={`px-[10px] rounded-[12px] text-[14px] font-medium ${
                    contactType === "phone"
                      ? "bg-[#007de4] text-white"
                      : "text-[#6b7688]"
                  }`}
                >
                  Тел
                </button>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
              Описание
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Расскажите подробнее..."
              className="w-full rounded-[16px] bg-[#f4f7fc] p-[14px] text-[16px] text-[#323232] outline-none resize-none"
            />
          </div>

          <ListingAttributesPicker
            type={type}
            ageGroup={ageGroup}
            onAgeGroupChange={setAgeGroup}
            gender={gender}
            onGenderChange={setGender}
            trustTags={trustTags}
            onTrustTagsChange={setTrustTags}
          />

          {type === "service" && (
            <label className="flex items-center justify-between px-[14px] py-[12px] rounded-[16px] bg-[#f4f7fc] cursor-pointer">
              <span className="text-[16px] font-medium text-[#323232]">
                Возможен выезд на дом
              </span>
              <input
                type="checkbox"
                checked={homeVisit}
                onChange={(e) => setHomeVisit(e.target.checked)}
                className="size-[18px] accent-[#007de4]"
              />
            </label>
          )}

          {/* Photos */}
          <div>
            <label className="text-[14px] font-medium text-[#8a94a6] block mb-[6px]">
              Фотографии (до 5 шт.)
            </label>
            <div className="flex flex-wrap gap-[8px]">
              {images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="relative size-[72px] rounded-[16px] overflow-hidden bg-[#f4f7fc]"
                >
                  <img
                    src={toCdnImageUrl(url)}
                    alt=""
                    className="size-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setImages((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute top-[4px] right-[4px] size-[22px] rounded-full bg-black/60 text-white flex items-center justify-center"
                  >
                    <Trash2 className="size-[12px]" />
                  </button>
                </div>
              ))}
              {images.length < 5 && (
                <label className="size-[72px] rounded-[16px] bg-[#f4f7fc] border border-dashed border-[#c7d3e6] flex flex-col items-center justify-center cursor-pointer text-[#007de4]">
                  {isUploading ? (
                    <Loader2 className="size-[20px] animate-spin" />
                  ) : (
                    <ImagePlus className="size-[20px]" />
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            {images[0] && (
              <div className="mt-[8px]">
                <AiAutofillButton
                  imageUrl={images[0]}
                  type={type}
                  onApplied={(s) => {
                    setTitle(s.title);
                    setDescription(s.description);
                    if (categories.some((c) => c.id === s.category_id)) {
                      setCategoryId(s.category_id);
                    }
                    if (type === "ad" && s.price !== null) {
                      setPrice(String(s.price));
                      setCurrency("KGS");
                    }
                    if (s.age_group) setAgeGroup(s.age_group);
                    if (s.gender) setGender(s.gender);
                    if (type === "ad" && s.trust_tags.length > 0) {
                      setTrustTags(s.trust_tags);
                    }
                    setError(null);
                  }}
                  onLimitReached={(msg) => setLimitMessage(msg)}
                  onError={(msg) => setError(msg)}
                />
              </div>
            )}
          </div>

          {error && (
            <p className="text-[15px] text-red-500 text-center">{error}</p>
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={isSubmitting || isUploading}
            onClick={handleSubmit}
            className="w-full h-[48px] rounded-[20px] bg-[#007de4] text-white text-[17px] font-medium flex items-center justify-center gap-[8px] disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="size-[18px] animate-spin" />
            ) : (
              "Сохранить изменения"
            )}
          </motion.button>
        </div>
      )}

      <LimitReachedModal
        isOpen={Boolean(limitMessage)}
        message={limitMessage ?? ""}
        onClose={() => setLimitMessage(null)}
      />
    </div>
  );
}
