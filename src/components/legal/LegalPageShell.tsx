"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ChevronRight, Cookie, FileText, ScanSearch, ShieldCheck } from "lucide-react";

export type LegalDocId = "privacy" | "terms" | "cookies" | "sdk";

interface LegalPageShellProps {
  current: LegalDocId;
  title: string;
  subtitle?: string;
  updatedAt?: string;
  children: React.ReactNode;
}

const LEGAL_LINKS: { id: LegalDocId; href: string; label: string; icon: typeof ShieldCheck }[] = [
  { id: "privacy", href: "/legal/privacy", label: "Политика конфиденциальности", icon: ShieldCheck },
  { id: "terms", href: "/legal/terms", label: "Пользовательское соглашение", icon: FileText },
  { id: "cookies", href: "/legal/cookies", label: "Политика Cookie", icon: Cookie },
  { id: "sdk", href: "/legal/sdk", label: "Проверка SDK", icon: ScanSearch },
];

export function LegalPageShell({
  current,
  title,
  subtitle,
  updatedAt,
  children,
}: LegalPageShellProps) {
  const router = useRouter();

  function handleBack() {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  }

  const otherDocs = LEGAL_LINKS.filter((item) => item.id !== current);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pb-[44px]"
    >
      <header className="sticky top-0 z-30 px-[19px] md:px-[28px] pt-[19px] pb-[12px] bg-[#e9f0fb]/85 backdrop-blur-md">
        <div className="max-w-[760px] mx-auto flex items-center gap-[12px]">
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleBack}
            aria-label="Назад"
            className="size-[45px] rounded-full bg-white flex items-center justify-center text-[#323232] shadow-[0_2px_10px_rgba(0,30,80,0.06)] shrink-0"
          >
            <ArrowLeft className="size-[20px]" strokeWidth={1.85} />
          </motion.button>
          <div className="min-w-0">
            <h1 className="text-[18px] font-semibold text-[#323232] leading-tight truncate">
              {title}
            </h1>
            {subtitle && (
              <p className="text-[12px] text-[#8a94a6] truncate">{subtitle}</p>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[760px] mx-auto px-[19px] md:px-[28px] pt-[4px] space-y-[12px]">
        {updatedAt && (
          <div className="inline-flex items-center px-[12px] py-[5px] rounded-full bg-white/80 text-[11px] font-medium text-[#8a94a6] shadow-[0_2px_8px_rgba(0,30,80,0.03)]">
            Редакция от {updatedAt}
          </div>
        )}

        {children}

        <section className="pt-[6px] space-y-[8px]">
          <h2 className="px-[6px] text-[12px] font-semibold text-[#8a94a6] uppercase tracking-wider">
            Другие документы
          </h2>
          <div className="bg-white rounded-[26px] overflow-hidden shadow-[0_2px_12px_rgba(0,30,80,0.03)] divide-y divide-[#f0f4fa]">
            {otherDocs.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="px-[16px] py-[13px] flex items-center justify-between gap-[10px] hover:bg-[#f7faff] transition-colors"
                >
                  <div className="flex items-center gap-[12px] min-w-0">
                    <div className="size-[34px] rounded-full bg-[#deeaff] text-[#007de4] flex items-center justify-center shrink-0">
                      <Icon className="size-[16px]" />
                    </div>
                    <span className="text-[14px] font-medium text-[#323232] truncate">
                      {item.label}
                    </span>
                  </div>
                  <ChevronRight className="size-[16px] text-[#8a94a6] shrink-0" />
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </motion.div>
  );
}
