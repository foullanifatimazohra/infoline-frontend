import { useTranslations } from "next-intl";
import Image from "next/image";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import type { AboutVision } from "@/lib/about-page";

/**
 * Vision & mission (Figma 406:3558). Two-column: statement copy on the left,
 * the layered composition on the right (pattern, capsule, cut-out photo,
 * crosses, gradient), revealed with the cinematic curtain wipe.
 *
 * `--u` is one Figma px: 1px from 1440 up. Below 1440 the composition scales
 * with the section so it keeps its proportions (two columns from lg; stacked
 * and fitted to the column below, where no Figma frame exists).
 *
 * Copy comes from the CMS (`aboutPage.vision`): `heading` is the statement beside
 * the accent rule, `statement` the first paragraph, and each pillar a further
 * paragraph led by its `title` in brand blue (the design's "Our mission:" line).
 * The eyebrow is the fixed UI label. All CMS text is rendered as text, never HTML.
 */
export default function Vision({ data }: { data: AboutVision }) {
  const t = useTranslations("AboutPage");

  return (
    <section className="relative overflow-hidden bg-brandblue-50 py-24 [container-type:inline-size] [--u:min(1px,calc((100cqw_-_48px)/593.461))] lg:py-32 lg:[--u:min(1px,max(calc(100cqw/1440),0.5px))]">
      <div className="mx-auto grid w-full max-w-360 grid-cols-1 items-center gap-14 px-6 lg:grid-cols-2 lg:items-start lg:gap-20 lg:px-10">
        <Stagger as="div" stagger={0.12}>
          <StaggerItem direction="start">
            <Eyebrow>{t("vision.eyebrow")}</Eyebrow>
          </StaggerItem>
          {/* Accent rule beside the statement. Figma 406:3577: 11×129, top
              aligned with the heading, 18px gap. Below lg it spans the (longer)
              wrapped heading instead. */}
          <div className="mt-5 flex gap-4 lg:gap-[18px]">
            <span
              aria-hidden
              className="mt-1.5 w-[11px] flex-none self-stretch bg-brandblue-500 lg:mt-0 lg:h-[129px] lg:self-start"
            />
            {data.heading && (
              <MaskText
                as="h2"
                className="max-w-[611px] text-[32px] leading-[1.1] font-black lg:text-[36px] lg:leading-11 text-slate-900"
                segments={[{ text: data.heading }]}
                amount={0.5}
                duration={0.85}
              />
            )}
          </div>
          {data.statement && (
            <p className="mt-6 max-w-[557px] text-[16px] leading-6 text-slate-600">
              {data.statement}
            </p>
          )}
          {data.pillars.map((pillar, i) => (
            <p key={`${i}-${pillar.title}`} className="mt-6 max-w-[557px] text-[16px] leading-6 text-slate-600">
              <span className="text-brandblue-400">
                {pillar.description ? `${pillar.title.replace(/[:：]\s*$/, "")}:` : pillar.title}
              </span>
              {pillar.description ? ` ${pillar.description}` : null}
            </p>
          ))}
        </Stagger>

        <Reveal direction="end" distance={48} duration={1} className="lg:self-start">
          {/* Composition box = capsule ∪ photo (593.461 × 376.003). Every layer
              below uses its Figma offset from the capsule's top-left, bottom to
              top: BG-pattern, capsule, photo, crosses, gradient (About AFTER
              Group 15, 636:23307: photo 636:23311 = stock 06 transparent
              cut-out, cropped at 2x from the Figma fill; two crosses
              636:23312/23315). The photo is never mirrored, in either direction. At
              1440 the capsule starts 3.64 right of the column and the photo
              8.21 below the eyebrow top, as in Figma; the pattern overflows the
              right edge and the section clips it. */}
          <div
            aria-hidden
            className="relative mx-auto h-[calc(376.003*var(--u))] w-[calc(593.461*var(--u))] lg:mx-0 lg:ms-[calc(3.64*var(--u))] lg:mt-[calc(8.21*var(--u))]"
          >
            <Image
              src="/assets/about/vision-pattern.svg"
              alt=""
              width={848}
              height={592}
              data-testid="about-vision-pattern"
              className="absolute left-[calc(-107.64*var(--u))] top-[calc(-146.21*var(--u))] h-[calc(592*var(--u))] w-[calc(847.636*var(--u))] max-w-[none]"
            />
            <div
              data-testid="about-vision-capsule"
              className="absolute left-0 top-[calc(199.92*var(--u))] h-[calc(175.903*var(--u))] w-full rounded-full bg-brandblue-500"
            />
            <Image
              src="/assets/about/vision-mission.webp"
              alt=""
              width={872}
              height={710}
              sizes="(min-width: 1024px) 436px, 70vw"
              data-testid="about-vision-photo"
              className="absolute left-[calc(93.36*var(--u))] top-[calc(20.79*var(--u))] h-[calc(355*var(--u))] w-[calc(436*var(--u))] max-w-[none] object-cover"
            />
            {[
              ["402.73", "27.8"],
              ["219.75", "27.8"],
            ].map(([x, y]) => (
              <Image
                key={x}
                src="/assets/about/vision-cross.svg"
                alt=""
                width={24}
                height={27}
                data-testid="about-vision-cross"
                style={{ left: `calc(${x} * var(--u))`, top: `calc(${y} * var(--u))` }}
                className="absolute h-[calc(26.909*var(--u))] w-[calc(23.321*var(--u))] max-w-[none]"
              />
            ))}
            <div
              data-testid="about-vision-overlay"
              className="absolute left-0 top-[calc(199.92*var(--u))] h-[calc(175.903*var(--u))] w-full rounded-full bg-[linear-gradient(to_bottom,rgba(15,78,110,0),rgba(15,78,110,0.3))]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
