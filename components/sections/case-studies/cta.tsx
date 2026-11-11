import { PillButton } from "@/components/sections/home-1/shared";
import { Reveal } from "@/components/ui/motion";
import CtaBackdrop from "./cta-backdrop";
import type { CaseStudiesCta } from "@/lib/case-studies";

/**
 * Closing contact band (Figma 406:4474) — the approved footage behind a
 * brand-dark panel. Heading, description and button come from the Case Studies
 * hub; the band is omitted without a heading, the button without a label and a
 * valid destination.
 */
export default function Cta({ cta }: { cta: CaseStudiesCta | null }) {
  if (!cta) return null;

  return (
    <section className="bg-white pb-16 lg:pb-24">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
        <Reveal
          as="div"
          className="relative overflow-hidden rounded-2xl bg-ink p-10 lg:px-11 lg:py-[81px]"
          amount={0.25}
          duration={1.15}
        >
          <CtaBackdrop image="/assets/options/bg.jpg" />

          <div className="relative z-10 flex flex-col justify-between gap-6 md:items-center lg:flex-row">
            <div className="flex max-w-[989px] flex-col gap-3">
              {/* Figma heading/2xl/bold: Avenir Black (900); Arabic uses the
                  nearest Tajawal weight (closure report, 7 Nov 2026). */}
              <h3 className="text-[28px] leading-9 font-black text-white lg:text-[36px] lg:leading-11">
                {cta.heading}
              </h3>
              {cta.description ? (
                <p className="text-[16px] leading-6 text-[#e3e3e3]">
                  {cta.description}
                </p>
              ) : null}
            </div>
            {cta.button ? (
              <PillButton href={cta.button.href}>{cta.button.label}</PillButton>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
