export default function ListingDetailLoading() {
  return (
    <div className="min-h-dvh pb-[36px] md:pt-[156px]">
      <div className="sticky top-0 z-30 md:hidden px-[19px] pt-[16px] pb-[10px] bg-[#e9f0fb]/90">
        <div className="flex items-center justify-between">
          <div className="size-[45px] rounded-full bg-white/80 animate-pulse" />
          <div className="flex items-center gap-[8px]">
            <div className="size-[45px] rounded-full bg-white/80 animate-pulse" />
            <div className="size-[45px] rounded-full bg-white/80 animate-pulse" />
          </div>
        </div>
      </div>

      <main className="max-w-[1280px] mx-auto px-[19px] md:px-[36px] pt-[4px] md:pt-[16px]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-[14px] md:gap-[28px] items-start">
          <div className="md:col-span-7 space-y-[12px]">
            <div className="w-full h-[300px] md:h-[440px] rounded-[28px] bg-white p-[4px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
              <div className="w-full h-full rounded-[24px] bg-[#e2eaf6] animate-pulse" />
            </div>
          </div>

          <div className="md:col-span-5 space-y-[12px]">
            <div className="bg-white rounded-[28px] p-[18px] md:p-[24px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
              <div className="h-[28px] w-[42%] rounded-full bg-[#e2eaf6] animate-pulse" />
              <div className="h-[22px] w-[88%] rounded-full bg-[#eef3fb] animate-pulse" />
              <div className="h-[16px] w-[55%] rounded-full bg-[#eef3fb] animate-pulse" />
              <div className="space-y-[8px] pt-[8px]">
                <div className="h-[14px] w-full rounded-full bg-[#f0f4fa] animate-pulse" />
                <div className="h-[14px] w-[92%] rounded-full bg-[#f0f4fa] animate-pulse" />
                <div className="h-[14px] w-[70%] rounded-full bg-[#f0f4fa] animate-pulse" />
              </div>
            </div>

            <div className="bg-white rounded-[28px] p-[16px] md:p-[20px] flex items-center gap-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
              <div className="size-[42px] rounded-full bg-[#e2eaf6] animate-pulse shrink-0" />
              <div className="flex-1 space-y-[6px]">
                <div className="h-[16px] w-[50%] rounded-full bg-[#e2eaf6] animate-pulse" />
                <div className="h-[12px] w-[36%] rounded-full bg-[#f0f4fa] animate-pulse" />
              </div>
              <div className="h-[42px] w-[110px] rounded-full bg-[#e2eaf6] animate-pulse shrink-0" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
