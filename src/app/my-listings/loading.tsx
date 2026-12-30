export default function MyListingsLoading() {
  return (
    <div className="min-h-dvh pb-[120px] md:pb-[48px] px-[19px] md:px-[36px] pt-[19px] md:pt-[32px] max-w-[1160px] mx-auto space-y-[16px]">
      <div className="flex items-center justify-between gap-[12px]">
        <div className="h-[26px] w-[180px] rounded-full bg-white/80 animate-pulse" />
        <div className="h-[42px] w-[120px] rounded-full bg-white/80 animate-pulse" />
      </div>
      <div className="flex gap-[8px]">
        <div className="h-[38px] w-[88px] rounded-full bg-white/80 animate-pulse" />
        <div className="h-[38px] w-[96px] rounded-full bg-white/80 animate-pulse" />
        <div className="h-[38px] w-[92px] rounded-full bg-white/80 animate-pulse" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[8px] md:gap-[16px]">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-[28px] p-[6px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
          >
            <div className="h-[180px] rounded-[24px] bg-[#e2eaf6] animate-pulse" />
            <div className="px-[8px] pb-[10px] space-y-[8px]">
              <div className="h-[16px] w-[55%] rounded-full bg-[#e2eaf6] animate-pulse" />
              <div className="h-[14px] w-[85%] rounded-full bg-[#f0f4fa] animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
