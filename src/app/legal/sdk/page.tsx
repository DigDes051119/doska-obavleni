import type { Metadata } from "next";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { SdkCheckView } from "@/components/legal/SdkCheckView";

export const metadata: Metadata = {
  title: "Проверка SDK",
  description:
    "Интерактивная проверка сторонних скриптов, трекеров и подключённых SDK на Kido Desk.",
  alternates: { canonical: "/legal/sdk" },
};

export default function SdkCheckPage() {
  return (
    <LegalPageShell
      current="sdk"
      title="Проверка SDK"
      subtitle="Скрипты, трекеры и хранилище"
      updatedAt="27 декабря 2026"
    >
      <SdkCheckView />
    </LegalPageShell>
  );
}
