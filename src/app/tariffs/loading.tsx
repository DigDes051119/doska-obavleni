export default function TariffsLoading() {
  return (
    <div className="min-h-dvh pb-[40px]">
      <header className="sticky top-0 z-30 px-[19px] md:px-[36px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85">
        <div className="max-w-[1020px] mx-auto flex items-center gap-[12px]">
          <div className="size-[45px] rounded-full bg-white/80 animate-pulse shrink-0" />
          <div className="h-[22px] w-[100px] rounded-full bg-white/80 animate-pulse" />
        </div>
      </header>

      <main className="max-w-[1060px] mx-auto px-[19px] md:px-[36px] pt-[4px] md:pt-[10px] grid grid-cols-1 md:grid-cols-3 gap-[12px] md:gap-[20px]">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white rounded-[26px] p-[20px] space-y-[14px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]"
          >
            <div className="flex items-center justify-between">
              <div className="h-[22px] w-[90px] rounded-full bg-[#e2eaf6] animate-pulse" />
              <div className="h-[18px] w-[80px] rounded-full bg-[#eef3fb] animate-pulse" />
            </div>
            <div className="space-y-[8px]">
              <div className="h-[14px] w-full rounded-full bg-[#f0f4fa] animate-pulse" />
              <div className="h-[14px] w-[90%] rounded-full bg-[#f0f4fa] animate-pulse" />
              <div className="h-[14px] w-[80%] rounded-full bg-[#f0f4fa] animate-pulse" />
            </div>
            <div className="h-[42px] w-full rounded-full bg-[#e2eaf6] animate-pulse" />
          </div>
        ))}
      </main>
    </div>
  );
}
