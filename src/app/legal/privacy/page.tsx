import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";

export const metadata: Metadata = {
  title: "Политика конфиденциальности",
  description:
    "Как сервис Kido Desk в Бишкеке собирает, использует и защищает персональные данные пользователей.",
  alternates: { canonical: "/legal/privacy" },
};

const SECTIONS = [
  {
    title: "1. Общие положения и оператор",
    body: (
      <>
        <p>
          Настоящая Политика конфиденциальности определяет порядок обработки и защиты
          персональных данных пользователей сервиса <b>Kido Desk</b> (сайт{" "}
          <b>kido-desk.com.kg</b>, г. Бишкек, Кыргызская Республика).
        </p>
        <p>
          Обработка данных осуществляется в соответствии с Законом Кыргызской
          Республики «Об информации персонального характера» и настоящей Политикой.
          Используя сайт, вы подтверждаете согласие с её условиями.
        </p>
      </>
    ),
  },
  {
    title: "2. Какие данные мы обрабатываем",
    body: (
      <ul className="list-disc pl-[18px] space-y-[6px]">
        <li>
          <b>При входе через Google (OAuth):</b> имя, адрес электронной почты (email) и
          ссылка на фото профиля.
        </li>
        <li>
          <b>Данные профиля:</b> телефон, город, ссылка на Instagram и аватар —
          указываются пользователем добровольно.
        </li>
        <li>
          <b>Контент объявлений и услуг:</b> заголовки, описания, цены, район,
          категория и загруженные фотографии.
        </li>
        <li>
          <b>Анонимная статистика посещений:</b> случайный идентификатор устройства{" "}
          <code className="text-[11px] bg-[#f7faff] px-[6px] py-[1px] rounded">
            kido_vid
          </code>
          , открытая страница, тип устройства, ОС, браузер и домен источника перехода
          (при согласии на аналитические cookie).
        </li>
        <li>
          <b>Геолокация на карте:</b> используется только в вашем браузере после явного
          разрешения, чтобы показать ваше положение на карте Бишкека. Координаты не
          отправляются и не сохраняются на наших серверах.
        </li>
      </ul>
    ),
  },
  {
    title: "3. Цели обработки и хранение",
    body: (
      <>
        <p>Мы используем данные исключительно для работы сервиса:</p>
        <ul className="list-disc pl-[18px] space-y-[6px]">
          <li>авторизация, публикация объявлений и связь покупателей с продавцами;</li>
          <li>модерация, защита от спама и мошенничества, работа тарифов;</li>
          <li>анализ посещаемости для улучшения интерфейса и контента.</li>
        </ul>
        <p>
          База данных, авторизация и изображения хранятся в инфраструктуре{" "}
          <b>Supabase</b>; хостинг и защита от атак обеспечиваются{" "}
          <b>Cloudflare</b>. Запросы к сервисам качества воздуха (WAQI,
          Sensor.Community, Open-Meteo) выполняются нашим сервером — ваш IP-адрес
          сторонним погодным API не передаётся.
        </p>
      </>
    ),
  },
  {
    title: "4. Передача третьим лицам",
    body: (
      <p>
        Мы <b>не продаём</b> и не передаём персональные данные рекламным сетям или
        брокерам данных. Сторонние рекламные трекеры (Google Analytics, Meta Pixel,
        Яндекс.Метрика и аналоги) на сайте не используются. Подробности доступны в
        разделе{" "}
        <Link href="/legal/sdk" className="text-[#007de4] font-medium underline underline-offset-2">
          Проверка SDK
        </Link>
        . Публичные контакты объявления (телефон, Instagram) видны пользователям,
        чтобы они могли связаться с автором.
      </p>
    ),
  },
  {
    title: "5. Права пользователя и удаление данных",
    body: (
      <>
        <p>
          Вы можете в любой момент изменить свои данные в разделе «Профиль», удалить
          свои объявления или отключить аналитические cookie в{" "}
          <Link
            href="/legal/cookies"
            className="text-[#007de4] font-medium underline underline-offset-2"
          >
            Политике Cookie
          </Link>
          .
        </p>
        <p>
          Чтобы полностью удалить аккаунт и связанные персональные данные, напишите
          нам на{" "}
          <a
            href="mailto:312agent007@gmail.com"
            className="text-[#007de4] font-medium underline underline-offset-2"
          >
            312agent007@gmail.com
          </a>{" "}
          или свяжитесь по телефону{" "}
          <a
            href="tel:+996778051119"
            className="text-[#007de4] font-medium underline underline-offset-2"
          >
            +996 778 051 119
          </a>
          .
        </p>
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      current="privacy"
      title="Политика конфиденциальности"
      subtitle="Обработка и защита данных"
      updatedAt="27 декабря 2026"
    >
      {SECTIONS.map((section) => (
        <section
          key={section.title}
          className="bg-white rounded-[26px] p-[18px] space-y-[8px] shadow-[0_2px_12px_rgba(0,30,80,0.04)]"
        >
          <h2 className="text-[15px] font-semibold text-[#323232]">
            {section.title}
          </h2>
          <div className="text-[13px] text-[#4a5568] leading-[1.55] space-y-[8px]">
            {section.body}
          </div>
        </section>
      ))}
    </LegalPageShell>
  );
}
