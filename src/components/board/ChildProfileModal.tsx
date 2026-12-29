"use client";

import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { UiconBaby, UiconCross, UiconTrash } from "@/components/ui/Uicons";
import {
  CHILD_AGE_OPTIONS,
  CHILD_GENDERS,
  heightToAgeGroup,
  saveLocalChildProfile,
  type AgeGroupId,
  type ChildGender,
  type ChildProfile,
} from "@/lib/listing-features";

interface ChildProfileModalProps {
  isOpen: boolean;
  initialProfile: ChildProfile | null;
  onClose: () => void;
  onSaved: (profile: ChildProfile | null) => void;
}

export function ChildProfileModal({
  isOpen,
  initialProfile,
  onClose,
  onSaved,
}: ChildProfileModalProps) {
  const [name, setName] = useState("");
  const [ageGroup, setAgeGroup] = useState<Exclude<AgeGroupId, "all">>("6-12m");
  const [gender, setGender] = useState<ChildGender>("any");
  const [heightCm, setHeightCm] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName(initialProfile?.name ?? "");
      setAgeGroup(initialProfile?.ageGroup ?? "6-12m");
      setGender(initialProfile?.gender ?? "any");
      setHeightCm(
        initialProfile?.heightCm ? String(initialProfile.heightCm) : ""
      );
    }
  }, [isOpen, initialProfile]);

  function handleHeightChange(val: string) {
    setHeightCm(val);
    const num = Number(val);
    if (Number.isFinite(num) && num >= 40 && num <= 180) {
      const suggested = heightToAgeGroup(num);
      if (suggested) setAgeGroup(suggested);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    const parsedHeight = heightCm.trim() ? Number(heightCm) : null;
    const profile: ChildProfile = {
      name: name.trim() || null,
      ageGroup,
      gender,
      heightCm:
        parsedHeight !== null &&
        Number.isFinite(parsedHeight) &&
        parsedHeight >= 40 &&
        parsedHeight <= 180
          ? parsedHeight
          : null,
    };

    saveLocalChildProfile(profile);

    // Sync to server if signed in (silently ignore 401 for guests)
    fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ child_profile: profile }),
    }).catch(() => {});

    setIsSaving(false);
    onSaved(profile);
    onClose();
  }

  function handleReset() {
    saveLocalChildProfile(null);
    fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ child_profile: null }),
    }).catch(() => {});
    onSaved(null);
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
            onClick={onClose}
            className="fixed inset-0 bg-black/30 backdrop-blur-[3px] z-[110]"
          />
          <motion.div
            initial={{ y: "100%", opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0.9 }}
            transition={{ type: "spring", stiffness: 360, damping: 32 }}
            className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:max-w-[460px] md:rounded-[28px] max-h-[90dvh] bg-white rounded-t-[28px] z-[110] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="md:hidden pt-[10px] pb-[4px] flex justify-center shrink-0">
              <div className="w-[36px] h-[4px] bg-[#e2e8f0] rounded-full" />
            </div>

            <div className="px-[20px] pt-[12px] md:pt-[20px] pb-[12px] flex items-center justify-between border-b border-[#f0f4fa] shrink-0">
              <div className="flex items-center gap-[10px]">
                <div className="size-[36px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                  <UiconBaby className="size-[18px]" />
                </div>
                <div>
                  <h2 className="text-[19px] font-semibold text-[#323232] leading-tight">
                    Профиль малыша
                  </h2>
                  <p className="text-[13px] text-[#8a94a6]">
                    Лента подстроится под возраст и размер
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Закрыть"
                className="size-[34px] rounded-full bg-[#f0f4fa] flex items-center justify-center text-[#323232]"
              >
                <UiconCross className="size-[18px]" />
              </button>
            </div>

            <div className="overflow-y-auto no-scrollbar px-[20px] py-[16px] space-y-[16px]">
              {/* Optional name & height */}
              <div className="grid grid-cols-2 gap-[8px]">
                <div>
                  <label className="text-[13px] font-medium text-[#8a94a6] block mb-[6px]">
                    Имя (необязательно)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Например: Амина"
                    maxLength={40}
                    className="w-full h-[44px] px-[14px] rounded-[16px] bg-[#f4f7fc] text-[15px] text-[#323232] placeholder:text-[#9aa4b5] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                  />
                </div>
                <div>
                  <label className="text-[13px] font-medium text-[#8a94a6] block mb-[6px]">
                    Рост, см (необяз.)
                  </label>
                  <input
                    type="number"
                    min={40}
                    max={180}
                    value={heightCm}
                    onChange={(e) => handleHeightChange(e.target.value)}
                    placeholder="Например: 80"
                    className="w-full h-[44px] px-[14px] rounded-[16px] bg-[#f4f7fc] text-[15px] text-[#323232] placeholder:text-[#9aa4b5] focus:outline-none focus:ring-2 focus:ring-[#007de4]/30"
                  />
                </div>
              </div>

              {/* Gender */}
              <div>
                <p className="text-[13px] font-medium text-[#8a94a6] mb-[8px]">
                  Пол
                </p>
                <div className="h-[42px] bg-[#f0f4fa] rounded-full p-[4px] flex items-center">
                  {CHILD_GENDERS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGender(g.id)}
                      className={`flex-1 h-full rounded-full text-[14px] font-medium transition-colors ${
                        gender === g.id
                          ? "bg-white text-[#007de4] shadow-sm"
                          : "text-[#323232]"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Age Group */}
              <div>
                <p className="text-[13px] font-medium text-[#8a94a6] mb-[8px]">
                  Возраст и размер
                </p>
                <div className="grid grid-cols-2 gap-[7px]">
                  {CHILD_AGE_OPTIONS.map((opt) => {
                    const isSelected = ageGroup === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAgeGroup(opt.id)}
                        className={`px-[12px] py-[10px] rounded-[16px] text-left transition-colors border ${
                          isSelected
                            ? "bg-[#deeaff] border-[#007de4] text-[#007de4]"
                            : "bg-[#f4f7fc] border-transparent text-[#323232] hover:bg-[#edf3fc]"
                        }`}
                      >
                        <p className="text-[14px] font-semibold leading-tight">
                          {opt.shortLabel}
                        </p>
                        <p
                          className={`text-[12px] mt-[2px] ${
                            isSelected ? "text-[#007de4]/80" : "text-[#8a94a6]"
                          }`}
                        >
                          {opt.heightRange}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-[8px] pt-[4px]">
                {initialProfile && (
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Сбросить профиль"
                    className="size-[48px] rounded-full bg-red-50 text-red-500 flex items-center justify-center shrink-0 hover:bg-red-100 transition-colors"
                  >
                    <UiconTrash className="size-[18px]" />
                  </button>
                )}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  disabled={isSaving}
                  onClick={handleSave}
                  className="flex-1 h-[48px] rounded-full bg-[#007de4] text-white text-[16px] font-medium shadow-[0_4px_14px_rgba(0,125,228,0.28)]"
                >
                  Показать подходящее
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
