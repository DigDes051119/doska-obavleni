import Link from "next/link";
import { UiconAngleDown } from "@/components/ui/Uicons";
import { SEO_CATEGORIES, SEO_LANDINGS, type SeoFaqItem } from "@/lib/seo";

interface SeoFooterBlockProps {
  heading?: string;
  body?: string;
  faqs?: SeoFaqItem[];
  excludeLandingSlug?: string;
  className?: string;
}

export function SeoFooterBlock({
  heading = "О Kido Desk в Бишкеке · разделы и частые вопросы",
  body = "Kido Desk — локальная площадка для родителей Бишкека. Покупайте, продавайте, обменивайте и отдавайте даром детскую одежду б/у и новую, обувь, коляски, кроватки и развивающие игрушки напрямую без комиссии. В разделе услуг собраны проверенные педиатры, няни и специалисты по детскому массажу, а на карте — актуальная чистота воздуха и парки города.",
  faqs = [],
  excludeLandingSlug,
  className = "mt-[28px]",
}: SeoFooterBlockProps) {
  const landings = SEO_LANDINGS.filter((l) => l.slug !== excludeLandingSlug);

  return (
    <footer className={className} aria-label="Популярные разделы и вопросы о Kido Desk">
      <details className="group bg-white/65 hover:bg-white/90 open:bg-white rounded-[22px] transition-colors shadow-[0_2px_10px_rgba(0,30,80,0.025)]">
        <summary className="list-none cursor-pointer px-[16px] py-[11px] flex items-center justify-between gap-[10px] text-[13.5px] font-medium text-[#7b8698] select-none">
          <span className="truncate">{heading}</span>
          <UiconAngleDown className="size-[16px] text-[#8a94a6] shrink-0 transition-transform group-open:rotate-180" />
        </summary>

        <div className="px-[18px] pb-[18px] pt-[12px] border-t border-[#f0f4fa] space-y-[14px]">
          <p className="text-[13.5px] md:text-[14px] leading-[1.55] text-[#5e6a7d]">
            {body}
          </p>

          {/* High-intent Bishkek Landing Links */}
          <div className="space-y-[7px]">
            <h3 className="text-[12px] font-semibold text-[#8a94a6] uppercase tracking-wider">
              Популярные запросы в Бишкеке
            </h3>
            <div className="flex flex-wrap gap-[6px]">
              {landings.map((item) => (
                <Link
                  key={item.slug}
                  href={`/bishkek/${item.slug}`}
                  className="px-[11px] py-[5px] rounded-full bg-[#deeaff] text-[#007de4] text-[13px] font-medium hover:bg-[#cfe2ff] transition-colors"
                >
                  {item.shortTitle}
                </Link>
              ))}
              <Link
                href="/map"
                className="px-[11px] py-[5px] rounded-full bg-[#e8f8ee] text-[#15803d] text-[13px] font-medium hover:bg-[#d8f3e3] transition-colors"
              >
                Карта воздуха Бишкек
              </Link>
            </div>
          </div>

          {/* Category Links */}
          <div className="space-y-[7px]">
            <h3 className="text-[12px] font-semibold text-[#8a94a6] uppercase tracking-wider">
              Все категории
            </h3>
            <div className="flex flex-wrap gap-[6px]">
              {SEO_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/category/${cat.slug}`}
                  className="px-[10px] py-[4px] rounded-full bg-[#f4f7fc] text-[#323232] text-[12.5px] font-medium hover:bg-[#e8eef8] transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Crawl-friendly Native FAQ Accordion */}
          {faqs.length > 0 && (
            <div className="space-y-[6px] pt-[8px] border-t border-[#f0f4fa]">
              <h3 className="text-[13.5px] font-semibold text-[#323232]">
                Частые вопросы
              </h3>
              <div className="divide-y divide-[#f0f4fa]">
                {faqs.map((faq) => (
                  <details key={faq.q} className="group/faq py-[8px]">
                    <summary className="list-none flex items-center justify-between gap-[10px] cursor-pointer text-[13.5px] font-medium text-[#323232]">
                      <span>{faq.q}</span>
                      <UiconAngleDown className="size-[15px] text-[#8a94a6] shrink-0 transition-transform group-open/faq:rotate-180" />
                    </summary>
                    <p className="mt-[5px] text-[13px] leading-[1.5] text-[#5e6a7d]">
                      {faq.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          )}
        </div>
      </details>
    </footer>
  );
}
