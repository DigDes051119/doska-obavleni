import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Тарифы размещения объявлений и услуг в Бишкеке",
  description:
    "Тарифы Free, Pro и Max на Kido Desk — публикация детских товаров и анкет специалистов со статусом «Проверен» в Бишкеке.",
  alternates: {
    canonical: "/tariffs",
  },
};

export default function TariffsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
