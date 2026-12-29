import Image from "next/image";
import { getLocale } from "next-intl/server";
import { CountUp, Stagger, StaggerItem } from "@/components/ui/motion";
import { PillButton } from "./shared";
import { getHomeSettingsSafe } from "@/lib/home-settings";

/**
 * Home-1 hero — full-bleed workshop photo under an ink wash, the headline on
 * the reading-start side and a frosted stats rail pinned to the bottom.
 *
 * RTL: the ink gradient that keeps the copy legible runs from the start edge,
 * so it is mirrored with `rtl:` (dark on the right in Arabic).
 *
 * Copy, photo, CTAs and the stats rail come from the CMS Home Settings (EN
 * `homePage.hero` / AR `homePageAr.heroAr`). A field the CMS has not filled
 * takes the approved fallback of the same language (lib/home-settings.ts);
 * an element is omitted only when neither has a value (the stats rail has no
 * fallback until its figures are approved). Without a photo the ink background shows.
 */
export default async function Hero() {
  const locale = await getLocale();
  const {
    status,
    settings: { hero, stats },
  } = await getHomeSettingsSafe(locale === "ar" ? "ar" : "en");
  const hasHeadline = Boolean(hero.headlineLead || hero.headlineAccent);

  return (
    // From lg the Hero is the Figma frame (406:3782): 794px tall, copy anchored
    // 188px from the top, stats band 184px (36 + 48 + 8 + 56 + 36). Below lg it
    // fills the viewport (no Figma frame at those widths).
    <section data-home-settings={status} className="relative isolate flex min-h-svh flex-col overflow-hidden bg-ink text-white lg:min-h-[794px]">
      {/* Background photo + washes */}
      {hero.image && (
        <Image
          src={hero.image.src}
          alt={hero.image.alt}
          fill
          priority
          sizes="100vw"
          // Below lg Arabic needs its own crop: the photo is not mirrored and the people
          // stand left of the English crop (review item 40).
          className="-z-20 object-cover object-[70%_center] max-lg:rtl:object-[30%_center]"
        />
      )}
      <div aria-hidden className="absolute inset-0 -z-10 bg-ink/60" />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/80 via-ink/40 to-transparent rtl:bg-gradient-to-l"
      />
      <div
        aria-hidden
        className="absolute -start-44 -top-52 -z-10 size-[618px] rounded-full bg-[radial-gradient(circle,rgba(11,180,255,0.3)_0%,rgba(11,180,255,0)_68%)] blur-2xl"
      />

      {/* Copy */}
      <div className="mx-auto flex w-full max-w-360 flex-1 items-center px-6 pt-32 pb-12 md:px-12 lg:items-start lg:px-20 lg:pt-[188px]">
        <Stagger
          as="div"
          className="w-full max-w-[768px]"
          stagger={0.12}
          delayChildren={0.1}
        >
          {/* Plain, unanimated h1 — it is the LCP element (same rule as the
              reference home), so it paints at full opacity immediately. */}
          {hasHeadline && (
            <h1 className="text-[40px] leading-[1.1] font-black tracking-normal sm:text-[52px] lg:text-[56px] lg:leading-[70px]">
              {hero.headlineLead}
              {hero.headlineLead && hero.headlineAccent ? " " : null}
              {hero.headlineAccent && (
                <span className="text-brandblue-400">{hero.headlineAccent}</span>
              )}
            </h1>
          )}

          {hero.description && (
            <StaggerItem
              as="p"
              className="mt-5 max-w-[641px] text-[15px] leading-6 text-slate-100 sm:text-[16px] lg:text-[18px] lg:leading-7"
            >
              {hero.description}
            </StaggerItem>
          )}

          {(hero.primaryCta || hero.secondaryCta) && (
            <StaggerItem className="mt-9 flex flex-wrap items-center gap-4">
              {hero.primaryCta && (
                <PillButton
                  href={hero.primaryCta.href}
                  size="lg"
                  className="lg:text-[18px] lg:leading-7 lg:[&_svg]:size-6"
                >
                  {hero.primaryCta.label}
                </PillButton>
              )}
              {hero.secondaryCta && (
                <PillButton
                  href={hero.secondaryCta.href}
                  size="lg"
                  variant="outline"
                  arrow={false}
                  className="[&:not(:hover)]:text-slate-700 lg:text-[18px] lg:leading-7"
                >
                  {hero.secondaryCta.label}
                </PillButton>
              )}
            </StaggerItem>
          )}
        </Stagger>
      </div>

      {/* Stats rail: omitted until the CMS has at least one complete figure. */}
      {stats.length > 0 && (
      <div className="bg-gradient-to-t from-[#041d2a]/54 to-transparent backdrop-blur-[8px]">
        <Stagger
          as="ul"
          className="mx-auto grid w-full max-w-360 grid-cols-2 px-6 md:px-12 lg:grid-cols-4 lg:px-14"
          stagger={0.08}
          amount={0.4}
        >
          {stats.map((stat, i) => (
            <StaggerItem
              as="li"
              key={`${stat.label}-${i}`}
              distance={24}
              // Figma column: 36px block padding, figure 44/48, 8px gap, label
              // 18/28. Below lg, pt-11 / mt-3 keep the figure and label glyphs
              // where they sat before the figure had a real line box.
              className="group border-white/10 pt-11 pb-6 max-lg:border-b sm:px-4 lg:py-9 lg:px-6 [&:nth-child(odd)]:max-sm:pe-4"
            >
              {/* Unit sits on the figure's baseline, as in Figma ("22yrs"). */}
              <p
                dir="ltr"
                className="flex h-10 items-baseline gap-1 text-[36px] leading-10 font-extrabold lg:h-12 text-white transition-colors duration-300 group-hover:text-brandblue-400 rtl:justify-end lg:text-[44px] lg:leading-12"
              >
                <CountUp value={stat.value} />
                {stat.unit && (
                  <span className="text-[16px] leading-6 font-semibold">
                    {stat.unit}
                  </span>
                )}
              </p>
              <p className="mt-3 max-w-[18ch] rtl:max-w-[26ch] text-[14px] leading-6 text-slate-100 sm:text-[16px] lg:mt-2 lg:text-[18px] lg:leading-7">
                {stat.label}
              </p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
      )}
    </section>
  );
}
