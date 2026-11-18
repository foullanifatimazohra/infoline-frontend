import { useTranslations } from "next-intl";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/button";
import { Reveal, MaskText } from "@/components/ui/motion";
import WhyJoinStack from "@/components/sections/careers/why-join-stack";
import type { CareersWhyJoin } from "@/lib/careers-page";

/**
 * "Why join" — dark panel with a centred header and the four proof points as a
 * column of alternating light / brand cards (Figma Careers › section#partners).
 *
 * The cards follow the Scroll Stack pattern (see `WhyJoinStack`): on desktop
 * each one pins and fans into a layered pile as it arrives. Below the stack
 * sits the "Ready for your next role?" glass CTA.
 *
 * Heading, intro and the cards (`benefitTitle`, `icon`) come from the CMS
 * (`careersPage.whyJoin`); the eyebrow is the fixed UI label. The glass CTA has no
 * slot in the contract (the CMS closing CTA feeds the band at the foot of the
 * page), so it stays a fixed block with its talent-network button disabled.
 */
export default function Learn({ data }: { data: CareersWhyJoin }) {
  const t = useTranslations("CareersPage");

  return (
    <section className="bg-white pt-20 pb-28">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <Reveal
          className="relative overflow-clip rounded-2xl bg-[#0D161B]"
          amount={0.25}
          duration={1.1}
        >
          {/* Background glows */}
          <div
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 z-0 h-[632px] w-[635px] -translate-x-1/2 rounded-[172px] bg-[radial-gradient(70.71%_70.71%_at_50%_50%,rgba(0,188,212,0.13)_0%,rgba(0,188,212,0)_70%)] blur-[13px]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-[10%] left-[-6.32%] z-0 h-[883px] w-[640px] rounded-[172px] bg-[radial-gradient(70.71%_70.71%_at_50%_50%,rgba(0,188,212,0.13)_0%,rgba(0,188,212,0)_70%)] blur-[13px]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-[10%] right-0 z-0 h-[730px] w-[640px] rounded-[172px] bg-[radial-gradient(70.71%_70.71%_at_50%_50%,rgba(0,188,212,0.13)_0%,rgba(0,188,212,0)_70%)] blur-[13px]"
          />

          <div className="relative z-10 flex flex-col items-center px-6 py-10 text-center lg:px-11 lg:pb-16">
            <Eyebrow tone="dark">{t("learn.eyebrow")}</Eyebrow>

            {data.heading && (
              <MaskText
                as="h2"
                className="mt-6 max-w-[551px] text-[32px] leading-[1.1] font-black text-white lg:text-[36px] lg:leading-11"
                segments={[{ text: data.heading }]}
                stagger={0.05}
                duration={0.85}
              />
            )}

            {data.intro && (
              <p className="mt-6 max-w-[643px] text-[16px] leading-6 text-[#CFD8DC]">
                {data.intro}
              </p>
            )}

            {data.benefits.length > 0 && <WhyJoinStack benefits={data.benefits} />}

            <div className="mt-14 flex w-full max-w-[1162px] flex-col gap-6 rounded-[20px] border border-brandblue-500/60 bg-[rgba(29,38,43,0.6)] p-6 text-start shadow-[0_24px_40px_0_rgba(62,193,240,0.12)] backdrop-blur-[6px] lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:p-8">
              <div className="flex max-w-[687px] flex-col gap-3">
                <h3 className="text-[24px] leading-7 font-extrabold text-white">
                  {t("learn.cta.title")}
                </h3>
                <p className="text-[16px] leading-6 text-[#CFD8DC]">
                  {t("learn.cta.description")}
                </p>
              </div>
              <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
                <Button
                  href={t("learn.cta.primary.href")}
                  size="md"
                  variant="primary"
                  icon={ArrowRight}
                  iconPosition="right"
                  className="h-11! text-[16px]!"
                >
                  {t("learn.cta.primary.label")}
                </Button>
                {/* Destination not confirmed yet — kept disabled, no link. */}
                <Button
                  type="button"
                  disabled
                  size="md"
                  variant="secondary"
                  className="h-11! cursor-not-allowed border-[#cfd8dc]! bg-white! text-[16px]! text-slate-600! opacity-60 hover:bg-white!"
                >
                  {t("learn.cta.secondary.label")}
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
