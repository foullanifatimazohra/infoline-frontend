import { useTranslations } from "next-intl";
import { PillButton } from "@/components/sections/home-1/shared";
import { MainBackground } from "@/components/ui/background";
import { Reveal, Stagger, StaggerItem, MaskText } from "@/components/ui/motion";
import { Link } from "@/i18n/navigation";
import HeroVideo from "@/components/sections/industries/hero-video";

import type { SectorCard } from "@/lib/industries";

/**
 * Industries hero. The headline is the Industries hub `hubHeadingLead` +
 * `hubHeadingAccent` (two typographic segments, each dropped alone when empty), the
 * paragraph is the hub intro and the numbered index lists the CMS industries; each is
 * omitted when the CMS has no value.
 */
export default function Hero({
  sectors,
  intro,
  headingLead,
  headingAccent,
}: {
  sectors: Pick<SectorCard, "id" | "number" | "title">[];
  intro: string | null;
  headingLead: string | null;
  headingAccent: string | null;
}) {
  const t = useTranslations("IndustriesPage");
  const headline = [headingLead, headingAccent].filter((s): s is string => !!s).map((text) => ({ text }));

  return (
    <section className="relative flex min-h-160 items-center overflow-hidden lg:min-h-[640px]">
      {/* Layer 1 — decorative background video (muted, looped, inline). It
          plays only while motion is allowed; reduced motion keeps a still frame. */}
      <HeroVideo
        src="/assets/industries-bg.webm"
        className="pointer-events-none absolute inset-0 -z-1 h-full w-full object-cover opacity-45"
      />

      {/* Layer 2 — melt the video into ink at the edges so the copy and the
          sector index stay readable over the moving backdrop. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-2 bg-gradient-to-b from-ink via-ink/55 to-ink"
      />

      <div className="mx-auto w-full max-w-360 px-6 pt-32 pb-16 lg:px-10 xl:px-20 lg:py-24">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_442px] lg:gap-20">
          {/* Left column */}
          <Stagger
            as="div"
            className="flex flex-col items-start"
            stagger={0.14}
            delayChildren={0.05}
            amount={0.3}
          >
            <StaggerItem
              className="mb-5 flex items-center gap-3.5"
              distance={40}
            >
              <span className="text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-brandblue-300">
                {t("hero.eyebrow")}
              </span>
            </StaggerItem>

            {headline.length ? (
              <MaskText
                as="h1"
                className="max-w-[665px] text-[40px] font-black leading-[1.17] text-white lg:text-[48px] lg:leading-14"
                segments={headline}
                orchestrated
                stagger={0.08}
                duration={0.95}
              />
            ) : null}

            {intro ? (
              <StaggerItem
                as="p"
                className="mt-6 max-w-[641px] text-[16px] leading-7 text-[#CFD8DC] lg:text-[18px]"
              >
                {intro}
              </StaggerItem>
            ) : null}

            <StaggerItem className="mt-10 flex flex-wrap items-center gap-4">
              <PillButton href={t("hero.primaryCta.href")} size="lg">
                {t("hero.primaryCta.label")}
              </PillButton>
            </StaggerItem>
          </Stagger>

          {/* Right column: numbered sector index (deep-links into the stack) */}
          {sectors.length ? (
          <div className="w-full">
            <Reveal
              as="p"
              className="mb-5 text-[13px] leading-4 uppercase tracking-[1.5px] text-slate-400"
              direction="up"
              distance={24}
              duration={0.7}
            >
              {t("hero.indexLabel")}
            </Reveal>
            <Stagger
              as="ul"
              className=""
              stagger={0.07}
              delayChildren={0.2}
              amount={0.15}
            >
              {sectors.map((s) => (
                <StaggerItem as="li" key={s.id} distance={28}>
                  {/* Plain anchor for the in-page hash target (native scroll,
                      no locale prefixing). */}
                  <Link
                    href={`#sec-${encodeURIComponent(s.id)}`}
                    className="group flex items-center gap-2.5 border-b border-[rgba(224,224,224,0.12)] py-3 text-[13px] transition-[background-color,transform] duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] hover:bg-white/[.02] hover:translate-x-3 rtl:hover:-translate-x-3"
                  >
                    <span className="text-[13px] leading-4 uppercase tracking-[1.5px] tabular-nums text-slate-400 group-hover:text-brandblue-400">
                      {s.number}
                    </span>
                    <span className="flex-1 text-[13px] leading-5 text-slate-200 transition-colors group-hover:text-white">
                      {s.title}
                    </span>
                  </Link>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
          ) : null}
        </div>
      </div>
      <MainBackground tone="translucent" />
    </section>
  );
}
