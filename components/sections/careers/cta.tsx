import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/button";
import { Reveal } from "@/components/ui/motion";
import BandVideoBackdrop from "@/components/ui/band-video-backdrop";
import type { CareersClosingCta } from "@/lib/careers-page";

/**
 * Closing CTA — the shared site-wide banner pattern (smoke photo parallax
 * behind a brand-dark panel): "Don't see your fit?" → general application.
 *
 * Heading, description and both buttons come from the CMS
 * (`careersPage.closingCta`). A button needs a label and a usable URL; one that
 * has only half is left out (reported by the loader). The band frame and footage
 * always render. This is a page-level CTA: it never uses a vacancy's `portalUrl`.
 */
export default function Cta({ data }: { data: CareersClosingCta }) {

  return (
    <section className="bg-brandblue-900/[0.04] pt-16 pb-24 lg:pt-12 lg:pb-24">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <Reveal
          as="div"
          className="relative overflow-hidden rounded-2xl bg-ink p-10 lg:px-11 lg:py-[69px]"
          amount={0.25}
          duration={1.15}
        >
          <BandVideoBackdrop image="/assets/options/bg.jpg" />

          <div className="relative z-10 flex flex-col justify-between gap-xl md:items-center lg:flex-row">
            {(data.heading || data.description) && (
              <div className="flex max-w-[688px] flex-col gap-3">
                {data.heading && (
                  <h3 className="text-[28px] leading-9 font-black text-white lg:text-[36px] lg:leading-11">
                    {data.heading}
                  </h3>
                )}
                {data.description && (
                  <p className="text-[16px] leading-6 text-slate-100">
                    {data.description}
                  </p>
                )}
              </div>
            )}
            {(data.primary || data.secondary) && (
              <div className="flex flex-col items-stretch gap-4 sm:flex-row sm:items-center">
                {data.primary && (
                  <Button
                    href={data.primary.href}
                    size="md"
                    variant="primary"
                    icon={ArrowRight}
                    iconPosition="right"
                  >
                    {data.primary.label}
                  </Button>
                )}
                {data.secondary && (
                  <Button
                    href={data.secondary.href}
                    size="md"
                    variant="secondary"
                    className="border-white bg-white !text-ink hover:border-white hover:bg-white/90"
                  >
                    {data.secondary.label}
                  </Button>
                )}
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
