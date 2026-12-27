import { useTranslations } from "next-intl";
import Image from "next/image";
import {
  MaskText,
  Stagger,
  StaggerItem,
  CountUp,
} from "@/components/ui/motion";
import type { HeroMovement } from "@/lib/case-studies";

const HERO_IMAGE = "/assets/careers-casestudies-branch/case-studies-review.webp";

/**
 * Case Studies hero — a photo under an ink wash with a soft radial glow, the page headline on
 * the left and the "headline movement" panel on the right: the three numbers the
 * three case studies below are about to prove, so the page's argument is stated
 * before the reader scrolls.
 *
 * CMS-driven: the headline is the Case Studies hub `hubHeading` (lead) +
 * `hubHeadingAccent` (accent), the intro paragraph is the hub intro and the movement
 * rows come from each case study's featured result. Each is omitted when the CMS has
 * no value (a lone lead or accent still renders); nothing is borrowed from the locale
 * files or the other language — see docs/backend/case-studies-cms-handoff.md.
 *
 * The photo is a decorative, founder-approved local asset: the hub has no image field.
 * Its open side sits behind the copy, so it is mirrored in RTL. From lg it fills the
 * hero, which is as tall as the 16:9 photo unless the viewport is shorter (720px
 * minimum); below lg it is a block under the copy, so text never covers the people.
 */
export default function Hero({
  headingLead,
  headingAccent,
  intro,
  movement,
}: {
  headingLead: string | null;
  headingAccent: string | null;
  intro: string | null;
  movement: HeroMovement[];
}) {
  const headline = [headingLead, headingAccent]
    .filter((s): s is string => !!s)
    .map((text) => ({ text }));
  const t = useTranslations("CaseStudiesPage");

  return (
    <section className="relative flex flex-col overflow-hidden bg-ink lg:min-h-[max(720px,min(56.25vw,100svh))] lg:flex-row lg:items-center">
      {/* Photo and its washes; mirrored as one in RTL, so the washes follow the copy. */}
      <div
        aria-hidden
        className="relative order-last aspect-[4/3] w-full sm:aspect-video lg:absolute lg:inset-0 lg:aspect-auto rtl:-scale-x-100"
      >
        <Image
          src={HERO_IMAGE}
          alt=""
          fill
          priority
          sizes="100vw"
          data-testid="case-studies-hero-image"
          className="object-cover object-[85%_center] lg:object-[60%_10%]"
        />
        {/* Stacked: a light wash, melting into the ink above. */}
        <div className="absolute inset-0 bg-ink/20 bg-gradient-to-b from-ink to-transparent to-35% lg:hidden" />
        {/* Behind the copy. The movement panel sits over the people, so it needs the heavier wash. */}
        <div className={`absolute inset-0 hidden lg:block ${movement.length ? "bg-ink/85" : "bg-ink/30"}`} />
        <div className="absolute inset-0 hidden bg-gradient-to-r from-ink/90 via-ink/60 to-transparent lg:block" />
        {/* Keeps the header links readable over the photo. */}
        <div className="absolute inset-x-0 top-0 hidden h-28 bg-gradient-to-b from-ink/80 to-transparent lg:block" />
      </div>

      {/* Radial glow, top start corner (per Figma). */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-1/5 start-[-14%] aspect-square w-[43%] rounded-full bg-[radial-gradient(circle,#1C97D4_0%,transparent_68%)] opacity-30 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-360 px-6 pb-8 pt-32 lg:px-10 lg:py-20">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1fr)_473px] lg:gap-20">
          {/* Left: eyebrow + headline */}
          <Stagger
            as="div"
            className="flex flex-col items-start"
            stagger={0.14}
            delayChildren={0.05}
            amount={0.3}
          >
            <StaggerItem className="mb-5" distance={40}>
              <span className="text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-brandblue-300 rtl:font-normal">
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
                className="mt-6 max-w-[60ch] text-[16px] leading-7 text-slate-100 lg:text-[18px]"
              >
                {intro}
              </StaggerItem>
            ) : null}
          </Stagger>

          {/* Right: headline movement panel (omitted when no case study has a featured result) */}
          {movement.length ? (
          <div>
            <Stagger as="div" stagger={0.09} delayChildren={0.25} amount={0.2}>
              <StaggerItem className="mb-4" distance={24}>
                <span className="text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-400 lg:text-slate-300 rtl:font-normal">
                  {t("hero.movementLabel")}
                </span>
              </StaggerItem>
              <ul>
                {movement.map((m, i) => (
                  <StaggerItem as="li" key={`${i}-${m.title}`} distance={28}>
                    <div className="flex items-center justify-between gap-8 border-b border-[rgba(224,224,224,0.12)] py-3">
                      <CountUp
                        value={m.value}
                        className="text-[32px] leading-10 font-extrabold tabular-nums text-brandblue-300 rtl:font-bold [direction:ltr]"
                      />
                      <div className="text-end">
                        <div className="text-[14px] leading-5 font-medium text-slate-100">
                          {m.title}
                        </div>
                        {m.subtitle ? (
                          <div className="mt-1.5 text-[13px] leading-5 text-slate-400 lg:text-slate-300">
                            {m.subtitle}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </StaggerItem>
                ))}
              </ul>
            </Stagger>
          </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
