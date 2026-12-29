import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { SEO_CATEGORIES, SEO_LANDINGS, type SeoFaqItem } from "@/lib/seo";

interface SeoFooterBlockProps {
  heading?: string;
  body?: string;
  faqs?: SeoFaqItem[];
  excludeLandingSlug?: string;
}

export function SeoFooterBlock({
  heading = "Детские вещи, объявления и услуги в Бишкеке",
  body = "Kido Desk — локальная площадка для родителей Бишкека. Покупайте, продавайте, обменивайте и отдавайте даром детскую одежду б/у и новую, обувь, коляски, кроватки и развивающие игрушки напрямую без комиссии. В разделе услуг собраны проверенные педиатры, няни и специалисты по детскому массажу, а на карте — актуальная чистота воздуха и парки города.",
  faqs = [],
  excludeLandingSlug,
}: SeoFooterBlockProps) {
  const landings = SEO_LANDINGS.filter((l) => l.slug !== excludeLandingSlug);

  return (
    <section
      aria-label="Популярные разделы и вопросы о Kido Desk"
      className="mt-[28px] bg-white rounded-[28px] p-[18px] md:p-[26px] shadow-[0_2px_12px_rgba(0,30,80,0.03)] space-y-[18px]"
    >
      <div className="space-y-[6px]">
        <h2 className="text-[18px] md:text-[20px] font-semibold text-[#323232]">
          {heading}
        </h2>
        <p className="text-[14px] md:text-[15px] leading-[1.55] text-[#5e6a7d]">
          {body}
        </p>
      </div>

      {/* High-intent Bishkek Landing Links */}
      <div className="space-y-[8px]">
        <h3 className="text-[13px] font-semibold text-[#8a94a6] uppercase tracking-wider">
          Популярные запросы в Бишкеке
        </h3>
        <div className="flex flex-wrap gap-[6px]">
          {landings.map((item) => (
            <Link
              key={item.slug}
              href={`/bishkek/${item.slug}`}
              className="px-[12px] py-[6px] rounded-full bg-[#deeaff] text-[#007de4] text-[13.5px] font-medium hover:bg-[#cfe2ff] transition-colors"
            >
              {item.shortTitle}
            </Link>
          ))}
          <Link
            href="/map"
            className="px-[12px] py-[6px] rounded-full bg-[#e8f8ee] text-[#15803d] text-[13.5px] font-medium hover:bg-[#d8f3e3] transition-colors"
          >
            Карта воздуха Бишкек
          </Link>
        </div>
      </div>

      {/* Category Links */}
      <div className="space-y-[8px]">
        <h3 className="text-[13px] font-semibold text-[#8a94a6] uppercase tracking-wider">
          Все категории
        </h3>
        <div className="flex flex-wrap gap-[6px]">
          {SEO_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/category/${cat.slug}`}
              className="px-[11px] py-[5px] rounded-full bg-[#f4f7fc] text-[#323232] text-[13px] font-medium hover:bg-[#e8eef8] transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Crawl-friendly Native FAQ Accordion */}
      {faqs.length > 0 && (
        <div className="space-y-[8px] pt-[6px] border-t border-[#f0f4fa]">
          <h3 className="text-[14px] font-semibold text-[#323232]">
            Частые вопросы
          </h3>
          <div className="divide-y divide-[#f0f4fa]">
            {faqs.map((faq) => (
              <details key={faq.q} className="group py-[10px]">
                <summary className="list-none flex items-center justify-between gap-[10px] cursor-pointer text-[14.5px] font-medium text-[#323232]">
                  <span>{faq.q}</span>
                  <ChevronDown className="size-[16px] text-[#8a94a6] shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-[6px] text-[14px] leading-[1.5] text-[#5e6a7d]">
                  {faq.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
