import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/button";
import { Reveal } from "@/components/ui/motion";
import type { SolutionsPartnerCta } from "@/lib/solutions";
import PartnerCtaVideo from "./partner-cta-video";

/**
 * Partner call-to-action banner: a <Reveal>-wrapped panel with a looping
 * background video (static image fallback, see PartnerCtaVideo) and its buttons.
 *
 * Everything is the Solutions hub `partnerCta` group: the band is omitted without a
 * heading, and each button without a label and a valid public destination. There is
 * no static copy and no disabled placeholder button.
 */
export default function PartnerCta({ cta }: { cta: SolutionsPartnerCta | null }) {
  if (!cta) return null;

  return (
    <section className="bg-white pb-6xl">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <Reveal
          as="div"
          className="relative overflow-hidden rounded-2xl bg-ink p-10 lg:px-11 lg:py-9"
          amount={0.25}
          duration={1.15}
        >
          <PartnerCtaVideo />

          <div className="relative z-10 flex flex-col items-start gap-6">
            <div className="flex max-w-[688px] flex-col gap-3">
              <h3 className="text-[28px] leading-9 font-black text-white lg:text-[36px] lg:leading-11">
                {cta.heading}
              </h3>
              {cta.description ? (
                <p className="text-[16px] leading-6 text-slate-100">{cta.description}</p>
              ) : null}
            </div>
            {cta.primary || cta.secondary ? (
              <div className="flex flex-wrap gap-4">
                {cta.primary ? (
                  <Button
                    href={cta.primary.href}
                    size="md"
                    variant="primary"
                    icon={ArrowRight}
                    iconPosition="right"
                  >
                    {cta.primary.label}
                  </Button>
                ) : null}
                {cta.secondary ? (
                  <Button href={cta.secondary.href} size="md" variant="secondary">
                    {cta.secondary.label}
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
