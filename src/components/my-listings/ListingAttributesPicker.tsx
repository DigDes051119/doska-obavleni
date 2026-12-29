"use client";

import { UiconCheck } from "@/components/ui/Uicons";
import {
  AGE_GROUPS,
  CHILD_GENDERS,
  TRUST_TAGS,
  type AgeGroupId,
  type ChildGender,
} from "@/lib/listing-features";
import type { ListingType } from "@/types/database";

interface ListingAttributesPickerProps {
  type: ListingType;
  ageGroup: AgeGroupId | null;
  onAgeGroupChange: (value: AgeGroupId | null) => void;
  gender: ChildGender;
  onGenderChange: (value: ChildGender) => void;
  trustTags: string[];
  onTrustTagsChange: (next: string[]) => void;
}

export function ListingAttributesPicker({
  type,
  ageGroup,
  onAgeGroupChange,
  gender,
  onGenderChange,
  trustTags,
  onTrustTagsChange,
}: ListingAttributesPickerProps) {
  function toggleTag(id: string) {
    if (trustTags.includes(id)) {
      onTrustTagsChange(trustTags.filter((t) => t !== id));
    } else {
      onTrustTagsChange([...trustTags, id]);
    }
  }

  return (
    <div className="space-y-[14px]">
      {/* Age Group */}
      <div>
        <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
          Возраст / размер малыша (для умного фильтра)
        </p>
        <div className="flex flex-wrap gap-[6px]">
          {AGE_GROUPS.map((opt) => {
            const isSelected = ageGroup === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onAgeGroupChange(isSelected ? null : opt.id)}
                className={`px-[11px] py-[6px] rounded-full text-[13px] font-medium transition-colors ${
                  isSelected
                    ? "bg-[#007de4] text-white"
                    : "bg-[#f0f4fa] text-[#323232] hover:bg-[#e5ecf7]"
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Gender */}
      <div>
        <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
          Пол ребёнка
        </p>
        <div className="h-[40px] bg-[#f0f4fa] rounded-full p-[4px] flex items-center">
          {CHILD_GENDERS.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => onGenderChange(g.id)}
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

      {/* Trust Checklist (only for ads) */}
      {type === "ad" && (
        <div>
          <p className="text-[14px] font-medium text-[#8a94a6] mb-[8px]">
            Чек-лист доверия (повышает отклик мам)
          </p>
          <div className="flex flex-wrap gap-[6px]">
            {TRUST_TAGS.map((tag) => {
              const isSelected = trustTags.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleTag(tag.id)}
                  className={`px-[11px] py-[7px] rounded-full text-[13px] font-medium inline-flex items-center gap-[5px] transition-colors border ${
                    isSelected
                      ? "bg-[#e8f8ee] border-[#22c55e] text-[#15803d]"
                      : "bg-[#f4f7fc] border-transparent text-[#323232] hover:bg-[#eaf0f9]"
                  }`}
                >
                  {isSelected && <UiconCheck className="size-[13px]" />}
                  <span>{tag.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
