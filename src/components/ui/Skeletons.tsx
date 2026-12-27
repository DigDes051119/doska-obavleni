"use client";

export function BoardSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-[7px] md:gap-[16px]">
      {Array.from({ length: 12 }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-[28px] w-full min-h-[275px] p-[4px] flex flex-col shadow-[0_2px_12px_rgba(0,30,80,0.03)] animate-pulse"
        >
          <div className="w-full h-[196px] rounded-[24px] bg-[#eef3fb]" />
          <div className="px-[8px] pt-[10px] pb-[12px] flex flex-col gap-[10px]">
            <div className="flex items-center justify-between gap-[8px]">
              <div className="h-[18px] w-[72px] rounded-full bg-[#eef3fb]" />
              <div className="h-[18px] w-[54px] rounded-full bg-[#eef3fb]" />
            </div>
            <div className="space-y-[6px]">
              <div className="h-[11px] w-full rounded-full bg-[#eef3fb]" />
              <div className="h-[11px] w-3/4 rounded-full bg-[#eef3fb]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MyListingsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-[10px] md:gap-[14px]">
      {Array.from({ length: 4 }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-[24px] p-[10px] flex gap-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] animate-pulse"
        >
          <div className="size-[84px] rounded-[18px] bg-[#eef3fb] shrink-0" />
          <div className="flex-1 flex flex-col justify-between py-[4px]">
            <div className="space-y-[6px]">
              <div className="h-[14px] w-3/4 rounded-full bg-[#eef3fb]" />
              <div className="h-[13px] w-[64px] rounded-full bg-[#eef3fb]" />
            </div>
            <div className="flex gap-[10px]">
              <div className="h-[11px] w-[60px] rounded-full bg-[#eef3fb]" />
              <div className="h-[11px] w-[50px] rounded-full bg-[#eef3fb] ml-auto" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-[12px] animate-pulse">
      <div className="bg-white rounded-[28px] p-[18px] flex items-center gap-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
        <div className="size-[58px] rounded-full bg-[#eef3fb] shrink-0" />
        <div className="flex-1 space-y-[8px]">
          <div className="h-[16px] w-1/2 rounded-full bg-[#eef3fb]" />
          <div className="h-[12px] w-2/3 rounded-full bg-[#eef3fb]" />
        </div>
      </div>
      <div className="bg-white rounded-[28px] p-[18px] space-y-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
        <div className="h-[44px] w-full rounded-[14px] bg-[#eef3fb]" />
        <div className="h-[44px] w-full rounded-[14px] bg-[#eef3fb]" />
        <div className="h-[44px] w-full rounded-[14px] bg-[#eef3fb]" />
        <div className="h-[46px] w-full rounded-full bg-[#eef3fb]" />
      </div>
    </div>
  );
}
