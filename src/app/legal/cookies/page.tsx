import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { CookieSettingsCard } from "@/components/legal/CookieSettingsCard";

export const metadata: Metadata = {
  title: "Политика Cookie",
  description:
    "Какие файлы cookie и данные localStorage использует Kido Desk и как управлять согласием.",
  alternates: { canonical: "/legal/cookies" },
};

const COOKIE_ITEMS = [
  {
    name: "sb-*-auth-token",
    type: "Обязательный · Cookie / localStorage",
    desc: "Сессия авторизации Supabase после входа через Google. Без неё невозможно управлять своими объявлениями и профилем.",
  },
  {
    name: "kido_cookie_consent_v1",
    type: "Обязательный · localStorage / Cookie",
    desc: "Хранит ваш выбор по использованию cookie на 12 месяцев, чтобы баннер не показывался повторно.",
  },
  {
    name: "kido_vid",
    type: "Аналитический · localStorage",
    desc: "Случайный анонимный идентификатор браузера для подсчёта уникальных посетителей внутри собственной аналитики Kido Desk. Отключается переключателем выше.",
  },
];

export default function CookiesPolicyPage() {
  return (
    <LegalPageShell
      current="cookies"
      title="Политика Cookie"
      subtitle="Файлы cookie и localStorage"
      updatedAt="27 декабря 2026"
    >
      <CookieSettingsCard />

      <section className="bg-white rounded-[26px] p-[18px] space-y-[8px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]">
        <h2 className="text-[15px] font-semibold text-[#323232]">
          Что такое cookie и localStorage
        </h2>
        <p className="text-[13px] text-[#4a5568] leading-[1.55]">
          Cookie и <code className="text-[11px] bg-[#f7faff] px-[6px] py-[1px] rounded">localStorage</code>{" "}
          — это небольшие служебные записи в памяти вашего браузера. Они помогают сайту
          удерживать вход в аккаунт, запоминать настройки и понимать, какие разделы
          наиболее полезны родителям Бишкека.
        </p>
      </section>

      <section className="bg-white rounded-[26px] p-[18px] space-y-[10px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]">
        <h2 className="text-[15px] font-semibold text-[#323232]">
          Какие записи мы используем
        </h2>
        <div className="space-y-[10px]">
          {COOKIE_ITEMS.map((item) => (
            <div key={item.name} className="rounded-[18px] bg-[#f7faff] p-[12px] space-y-[4px]">
              <code className="text-[12px] font-semibold text-[#007de4] break-all">
                {item.name}
              </code>
              <p className="text-[11px] font-medium text-[#8a94a6]">{item.type}</p>
              <p className="text-[12.5px] text-[#4a5568] leading-[1.45]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white rounded-[26px] p-[18px] space-y-[8px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]">
        <h2 className="text-[15px] font-semibold text-[#323232]">
          Без рекламных трекеров
        </h2>
        <p className="text-[13px] text-[#4a5568] leading-[1.55]">
          На Kido Desk не подключены сторонние рекламные сети и кросс-сайтовые
          трекеры. Убедиться в этом в реальном времени можно на странице{" "}
          <Link
            href="/legal/sdk"
            className="text-[#007de4] font-medium underline underline-offset-2"
          >
            Проверка SDK
          </Link>
          . Вы также можете очистить cookie и хранилище сайта в настройках своего
          браузера.
        </p>
      </section>
    </LegalPageShell>
  );
}
