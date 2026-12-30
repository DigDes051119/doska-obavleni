export default function LegalLoading() {
  return (
    <div className="min-h-dvh pb-[44px]">
      <header className="sticky top-0 z-30 px-[19px] md:px-[28px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85">
        <div className="max-w-[760px] mx-auto flex items-center gap-[12px]">
          <div className="size-[45px] rounded-full bg-white/80 animate-pulse shrink-0" />
          <div className="h-[22px] w-[210px] rounded-full bg-white/80 animate-pulse" />
        </div>
      </header>

      <main className="max-w-[760px] mx-auto px-[19px] md:px-[28px] pt-[8px] space-y-[12px]">
        <div className="bg-white rounded-[26px] p-[20px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="h-[18px] w-[55%] rounded-full bg-[#e2eaf6] animate-pulse" />
          <div className="h-[14px] w-full rounded-full bg-[#f0f4fa] animate-pulse" />
          <div className="h-[14px] w-[96%] rounded-full bg-[#f0f4fa] animate-pulse" />
          <div className="h-[14px] w-[82%] rounded-full bg-[#f0f4fa] animate-pulse" />
        </div>
        <div className="bg-white rounded-[26px] p-[20px] space-y-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="h-[18px] w-[48%] rounded-full bg-[#e2eaf6] animate-pulse" />
          <div className="h-[14px] w-full rounded-full bg-[#f0f4fa] animate-pulse" />
          <div className="h-[14px] w-[92%] rounded-full bg-[#f0f4fa] animate-pulse" />
        </div>
      </main>
    </div>
  );
}
