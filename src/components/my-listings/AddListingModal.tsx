"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X, ImagePlus, Trash2, Loader2 } from "lucide-react";
import { convertToWebp } from "@/lib/image/toWebp";
import { toCdnImageUrl } from "@/lib/storage/cdn";
import { LimitReachedModal } from "@/components/profile/LimitReachedModal";
import { ListingAttributesPicker } from "@/components/my-listings/ListingAttributesPicker";
import { AiAutofillButton } from "@/components/my-listings/AiAutofillButton";
import type { AgeGroupId, ChildGender } from "@/lib/listing-features";
import type { Category, ListingStatus, ListingType, ListingWithDetails } from "@/types/database";

interface AddListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (listing: ListingWithDetails) => void;
}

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

export function AddListingModal({ isOpen, onClose, onCreated }: AddListingModalProps) {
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
    async function loadCats() {
      try {
        const res = await fetch(`/api/categories?type=${type}`);
        if (res.ok) {
          const json = await res.json();
          if (!cancelled && Array.isArray(json.categories) && json.categories.length > 0) {
            setCategories(json.categories);
            setCategoryId(json.categories[0].id);
            return;
          }
        }
      } catch {
        // Fallback
      }
      if (!cancelled) {
        setCategories(FALLBACK_CATEGORIES[type]);
        setCategoryId(FALLBACK_CATEGORIES[type][0].id);
      }
    }
    loadCats();
    return () => {
      cancelled = true;
    };
  }, [type]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setIsUploading(true);
    setError(null);

    try {
      const toProcess = files.slice(0, 8 - images.length);
      const webpFiles = await Promise.all(
        toProcess.map((f) => convertToWebp(f, 1280, 0.8))
      );

      const formData = new FormData();
      webpFiles.forEach((f) => formData.append("files", f));

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (res.ok) {
        const json = await res.json();
        setImages((prev) => [...prev, ...(json.urls ?? [])].slice(0, 8));
      } else {
        const json = await res.json().catch(() => ({}));
        setError(json.error || "Не удалось загрузить фото");
      }
    } catch {
      setError("Ошибка сети при загрузке фото");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSubmit(status: ListingStatus) {
    setError(null);
    if (title.trim().length < 3) {
      setError("Заголовок должен быть не менее 3 символов");
      return;
    }
    if (description.trim().length < 10) {
      setError("Описание должно быть не менее 10 символов");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        type,
        category_id: categoryId,
        title: title.trim(),
        description: description.trim(),
        price: price ? Number(price) : null,
        currency,
        location: location.trim() || null,
        contact_phone: contactPhone.trim() || null,
        contact_type: contactType,
        images: images.filter((u) => u.startsWith("http")),
        status,
        age_group: ageGroup,
        gender,
        trust_tags: type === "ad" ? trustTags : [],
      };

      const res = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const text = await res.text();
      let json: {
        listing?: ListingWithDetails;
        error?: string;
        details?: { limitReached?: boolean };
      } = {};
      try {
        json = JSON.parse(text);
      } catch {
        // Non-JSON response
      }

      if (res.ok && json.listing) {
        onCreated(json.listing);
        resetAndClose();
      } else if (json.details?.limitReached) {
        setLimitMessage(json.error || "Достигнут лимит вашего тарифа.");
      } else {
        setError(
          json.error || `Ошибка сервера (${res.status}). Попробуйте ещё раз.`
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Ошибка сети. Попробуйте позже."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetAndClose() {
    setTitle("");
    setPrice("");
    setLocation("");
    setContactPhone("");
    setContactType("whatsapp");
    setDescription("");
    setAgeGroup(null);
    setGender("any");
    setTrustTags([]);
    setImages([]);
    setError(null);
    onClose();
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={resetAndClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[3px] z-[100]"
          />
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 400) {
                resetAndClose();
              }
            }}
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[393px] max-h-[92dvh] bg-white rounded-t-[32px] z-[100] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="pt-[10px] pb-[6px] flex justify-center shrink-0">
              <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full" />
            </div>

            <div className="px-[20px] pb-[12px] flex items-center justify-between shrink-0">
              <h2 className="text-[21px] font-semibold text-[#323232]">
                Новое {type === "ad" ? "объявление" : "услуга"}
              </h2>
              <button
                type="button"
                onClick={resetAndClose}
                className="size-[34px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232]"
              >
                <X className="size-[17px]" />
              </button>
            </div>

            <div className="overflow-y-auto no-scrollbar px-[20px] pb-[28px] space-y-[14px]">
              {/* Type Switcher */}
              <div className="h-[42px] bg-[#f0f4fa] rounded-full p-[4px] flex items-center">
                {(["ad", "service"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`flex-1 h-full rounded-full text-[15px] font-medium transition-colors ${
                      type === t
                        ? "bg-white text-[#007de4] shadow-sm"
                        : "text-[#323232]"
                    }`}
                  >
                    {t === "ad" ? "Объявление" : "Услуга"}
                  </button>
                ))}
              </div>

              {/* Photo Upload */}
              <div>
                <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
                  Фотографии ({images.length}/8)
                </p>
                <div className="flex gap-[8px] overflow-x-auto no-scrollbar pb-[4px]">
                  {images.length < 8 && (
                    <label className="size-[76px] shrink-0 rounded-[18px] bg-[#f0f4fa] border border-dashed border-[#007de4]/40 flex flex-col items-center justify-center text-[#007de4] cursor-pointer">
                      {isUploading ? (
                        <Loader2 className="size-[20px] animate-spin" />
                      ) : (
                        <>
                          <ImagePlus className="size-[20px]" />
                          <span className="text-[14px] mt-[3px]">Добавить</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                  )}

                  {images.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative size-[76px] shrink-0 rounded-[18px] overflow-hidden bg-[#f0f4fa]"
                    >
                      <img src={toCdnImageUrl(src)} alt="" className="size-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="absolute top-[4px] right-[4px] size-[22px] rounded-full bg-black/55 text-white flex items-center justify-center"
                      >
                        <Trash2 className="size-[12px]" />
                      </button>
                    </div>
                  ))}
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

              {/* Categories */}
              <div>
                <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
                  Категория
                </p>
                <div className="flex flex-wrap gap-[6px]">
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`px-[12px] py-[6px] rounded-full text-[14px] font-medium transition-colors ${
                        categoryId === cat.id
                          ? "bg-[#007de4] text-white"
                          : "bg-[#f0f4fa] text-[#323232]"
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    type === "ad" ? "Название товара" : "Название услуги (напр. Педиатр)"
                  }
                  className="w-full h-[46px] px-[16px] rounded-[16px] bg-[#f4f7fc] text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                />
              </div>

              {/* Price + Currency & Location */}
              <div className="grid grid-cols-2 gap-[8px]">
                <div className="h-[46px] pl-[14px] pr-[6px] rounded-[16px] bg-[#f4f7fc] flex items-center gap-[6px] focus-within:ring-2 focus-within:ring-[#007de4]/30">
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Цена"
                    className="w-full min-w-0 bg-transparent text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
                  />
                  <div className="flex items-center bg-white rounded-[11px] p-[2px] shrink-0">
                    <button
                      type="button"
                      onClick={() => setCurrency("KGS")}
                      aria-label="Сом"
                      className={`h-[30px] w-[30px] rounded-[9px] flex items-center justify-center transition-colors ${
                        currency === "KGS"
                          ? "bg-[#deeaff] text-[#007de4]"
                          : "text-[#8a94a6]"
                      }`}
                    >
                      <img
                        src="/figma/90fcb.svg"
                        alt="сом"
                        className="h-[13px] w-[9px] object-contain"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCurrency("USD")}
                      aria-label="Доллар"
                      className={`h-[30px] w-[30px] rounded-[9px] text-[16px] font-semibold flex items-center justify-center transition-colors ${
                        currency === "USD"
                          ? "bg-[#deeaff] text-[#007de4]"
                          : "text-[#8a94a6]"
                      }`}
                    >
                      $
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Город / район"
                  className="w-full h-[46px] px-[16px] rounded-[16px] bg-[#f4f7fc] text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                />
              </div>

              {/* Contact Phone + WhatsApp / Mobile toggle */}
              <div className="h-[46px] pl-[14px] pr-[6px] rounded-[16px] bg-[#f4f7fc] flex items-center gap-[6px] focus-within:ring-2 focus-within:ring-[#007de4]/30">
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Телефон (+996 700 000 000)"
                  className="w-full min-w-0 bg-transparent text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none"
                />
                <div className="flex items-center bg-white rounded-[11px] p-[2px] shrink-0">
                  <button
                    type="button"
                    onClick={() => setContactType("whatsapp")}
                    className={`h-[30px] px-[9px] rounded-[9px] text-[14px] font-medium transition-colors ${
                      contactType === "whatsapp"
                        ? "bg-[#e3f9ec] text-[#16a34a]"
                        : "text-[#8a94a6]"
                    }`}
                  >
                    WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => setContactType("phone")}
                    className={`h-[30px] px-[9px] rounded-[9px] text-[14px] font-medium transition-colors ${
                      contactType === "phone"
                        ? "bg-[#deeaff] text-[#007de4]"
                        : "text-[#8a94a6]"
                    }`}
                  >
                    Звонок
                  </button>
                </div>
              </div>

              {/* Description */}
              <div>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Подробное описание..."
                  className="w-full p-[16px] rounded-[16px] bg-[#f4f7fc] text-[16px] text-[#323232] placeholder:text-[#8a94a6] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30 resize-none"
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

              {error && (
                <p className="text-[14px] text-red-500 px-[4px]">{error}</p>
              )}

              {/* Actions */}
              <div className="flex gap-[8px] pt-[4px]">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSubmit("draft")}
                  className="flex-1 h-[48px] rounded-full bg-[#f0f4fa] text-[#323232] text-[15px] font-medium disabled:opacity-50"
                >
                  В черновики
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => handleSubmit("active")}
                  className="flex-[1.5] h-[48px] rounded-full bg-[#007de4] text-white text-[16px] font-medium disabled:opacity-50 flex items-center justify-center gap-[6px]"
                >
                  {isSubmitting && <Loader2 className="size-[16px] animate-spin" />}
                  Опубликовать
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
      <LimitReachedModal
        isOpen={Boolean(limitMessage)}
        message={limitMessage ?? ""}
        onClose={() => setLimitMessage(null)}
      />
    </AnimatePresence>,
    document.body
  );
}
