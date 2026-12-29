import { useTranslations } from "next-intl";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import type { AboutDocumentsData } from "@/lib/about-documents";

type Doc = { key: string; title: string; meta: string | null; cta: string; href: string | null };

/**
 * Company documents — download rows for the company profile (Figma 406:3687). The
 * EN and AR PDFs, the section heading/intro and the row labels come from the CMS
 * (`aboutSettings.companyProfile`, see `lib/about-documents.ts`); the DOWNLOAD
 * word and the fallback row labels are locale UI strings. A row without a usable
 * file (CMS empty, failed, or a non-PDF/unsafe URL) keeps the DOWNLOAD action as
 * a disabled, grey button: no link, not focusable, so nothing pretends to work.
 * With a real file the whole card is a download link and the action is brand blue.
 */
export default function Documents({ data }: { data: AboutDocumentsData }) {
  const t = useTranslations("AboutPage");
  const defaults = t.raw("documents.items") as { title: string; cta: string }[];
  const items: Doc[] = data.rows.map((row, i) => ({
    key: row.key,
    title: row.label ?? defaults[i]?.title ?? "",
    meta: row.meta,
    cta: defaults[i]?.cta ?? "",
    href: row.href,
  }));
  const heading = data.heading ?? t("documents.title");
  const intro = data.intro ?? t("documents.description");
  // No file in either language: the section has nothing to offer yet (review item 22).
  if (!items.some((doc) => doc.href)) return null;

  return (
    <section className="pt-12 pb-24 lg:pb-32">
      <div className="grid w-full max-w-360 grid-cols-1 items-start gap-12 px-6 lg:grid-cols-2 lg:gap-20 lg:px-30 mx-auto">
        <div>
          <Eyebrow>
            {t("documents.eyebrow")}
          </Eyebrow>
          <MaskText
            as="h2"
            className="mt-5 max-w-[414px] text-[32px] leading-[1.1] font-black lg:text-[36px] lg:leading-11 text-slate-900"
            segments={[{ text: heading }]}
            amount={0.5}
            duration={0.85}
          />
          <p className="mt-5 max-w-[478px] text-[16px] leading-6 text-slate-600">
            {intro}
          </p>
        </div>

        <Stagger
          as="div"
          className="flex flex-col gap-4 lg:max-w-[549px]"
          stagger={0.12}
          amount={0.3}
        >
          {items.map((doc) => {
            const available = doc.href !== null;
            const rowClass =
              "group flex items-center gap-3 rounded-2xl border border-[#e0e0e0] bg-white p-6 shadow-[0_6px_6px_rgba(52,55,70,0.06)]";
            const row = (
              <>
                <Image
                  src="/assets/about/pdf-icon.svg"
                  alt=""
                  aria-hidden
                  width={40}
                  height={40}
                  className="size-10 flex-none"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-5 font-bold text-slate-900">
                    {doc.title}
                  </span>
                  {doc.meta ? (
                    <span className="mt-1 block text-[13px] leading-5 text-slate-900">
                      {doc.meta}
                    </span>
                  ) : null}
                </span>
                {available ? (
                  <span className="inline-flex flex-none items-center gap-1.5 text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-brandblue-600">
                    {doc.cta}
                    <ArrowRight
                      className="size-4 rtl:rotate-180 transition-transform duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                      strokeWidth={1.75}
                    />
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-label={`${doc.cta}: ${doc.title}`}
                    className="inline-flex flex-none cursor-not-allowed items-center gap-1.5 text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-400"
                  >
                    {doc.cta}
                    <ArrowRight className="size-4 rtl:rotate-180" strokeWidth={1.75} />
                  </button>
                )}
              </>
            );
            return (
              <StaggerItem key={doc.key}>
                {available ? (
                  <a
                    download
                    href={doc.href ?? undefined}
                    className={`${rowClass} transition-colors hover:border-brandblue-500/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandblue-500`}
                  >
                    {row}
                  </a>
                ) : (
                  <div className={rowClass}>{row}</div>
                )}
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
