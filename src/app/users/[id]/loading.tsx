export default function UserProfileLoading() {
  return (
    <div className="min-h-dvh pb-[40px]">
      <header className="sticky top-0 z-30 px-[19px] md:px-[28px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85">
        <div className="max-w-[960px] mx-auto flex items-center gap-[12px]">
          <div className="size-[45px] rounded-full bg-white/80 animate-pulse shrink-0" />
          <div className="h-[22px] w-[150px] rounded-full bg-white/80 animate-pulse" />
        </div>
      </header>

      <main className="max-w-[960px] mx-auto px-[19px] md:px-[28px] pt-[8px] space-y-[16px]">
        <div className="bg-white rounded-[28px] p-[24px] flex flex-col items-center gap-[12px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]">
          <div className="size-[88px] rounded-full bg-[#e2eaf6] animate-pulse" />
          <div className="h-[20px] w-[160px] rounded-full bg-[#e2eaf6] animate-pulse" />
          <div className="h-[14px] w-[110px] rounded-full bg-[#f0f4fa] animate-pulse" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-[8px] md:gap-[16px]">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-[28px] p-[6px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.03)]"
            >
              <div className="h-[180px] rounded-[24px] bg-[#e2eaf6] animate-pulse" />
              <div className="px-[8px] pb-[10px] space-y-[8px]">
                <div className="h-[16px] w-[60%] rounded-full bg-[#e2eaf6] animate-pulse" />
                <div className="h-[14px] w-[90%] rounded-full bg-[#f0f4fa] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
