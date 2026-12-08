import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
});

export const metadata: Metadata = {
  title: "Доска объявлений и услуги",
  description: "Мобильная доска объявлений и услуг",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#e9f0fb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" className={interTight.variable}>
      <body className="font-[family-name:var(--font-inter-tight)] antialiased bg-[#e9f0fb] text-[#323232] min-h-dvh flex justify-center">
        {/* Mobile-only shell (393px iPhone viewport) */}
        <div className="relative w-full max-w-[393px] min-h-dvh bg-[#e9f0fb] overflow-x-hidden">
          {children}
        </div>
      </body>
    </html>
  );
}
