"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { useMediaQuery } from "@/hooks/use-media-query";
import { Eyebrow } from "@/components/sections/home-1/shared";
import Button from "@/components/ui/button";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";

import type { IndustriesPageData, SectorCard as Sector } from "@/lib/industries";

/** Sticky pin line in px — Tailwind `top-[6.5rem]` on each article. */
const PIN = 104;
/** Perspective (px) on the article; the starting reference from the Designer. */
const PERSPECTIVE = 500;
/** Tilt (deg) around the horizontal axis when a card first enters the viewport. */
const ENTER_TILT = 20;

/**
 * The sector stack. Every card is a CMS industry (title, summary, tags, photo,
 * button); an empty headline or button takes the Figma-derived fallback copy
 * (lib/industries.ts), any other empty part is omitted.
 * The section title is the Industries hub heading. The card headline is
 * `industryHeadline`; the sector icon (`sectorIcon`) belongs to the Homepage rail.
 */
export default function Sectors({
  status,
  sectors,
  heading,
  description = null,
}: {
  status: IndustriesPageData["status"];
  sectors: Sector[];
  heading: string | null;
  /** Figma Industries AFTER sectors intro; no CMS field. */
  description?: string | null;
}) {
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const reduce = useReducedMotion();
  const tiltEnabled = isDesktop && !reduce;
  const t = useTranslations("IndustriesPage");

  /**
   * Deep-link correction (e.g. /industries#sec-telecom from the home grid).
   *
   * Every sector article is `position: sticky` with a scroll-driven recede
   * animation, so the browser's built-in hash scroll can align against a
   * stuck/scaled box instead of the article's natural flow position — landing
   * deep-links on the wrong card. This effect recomputes the target's natural
   * offset from LAYOUT metrics (offsetHeight ignores transforms; preceding
   * siblings + the container's row gap) and applies it directly, so the
   * landing point is exact regardless of sticky/animation state. Re-applied
   * after fonts/images settle so late layout shifts can't undo it.
   */
  useEffect(() => {
    const applyHashScroll = () => {
      const hash = window.location.hash;
      if (!hash.startsWith("#sec-")) return;
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      const scroller = document.scrollingElement;
      if (!el || !scroller) return;

      const container = el.parentElement;
      let naturalTop: number;
      if (container) {
        const gap = parseFloat(getComputedStyle(container).rowGap || "0") || 0;
        let acc = 0;
        let node = container.firstElementChild as HTMLElement | null;
        while (node && node !== el) {
          acc += node.offsetHeight + gap; // offsetHeight: layout size, sticky/transform-proof
          node = node.nextElementSibling as HTMLElement | null;
        }
        naturalTop = container.getBoundingClientRect().top + scroller.scrollTop + acc;
      } else {
        naturalTop = el.getBoundingClientRect().top + scroller.scrollTop;
      }

      const margin = parseFloat(getComputedStyle(el).scrollMarginTop || "0") || 0;
      const target = Math.max(0, naturalTop - margin);
      if (Math.abs(scroller.scrollTop - target) > 2) {
        scroller.scrollTop = target;
      }
    };

    applyHashScroll();
    const t = setTimeout(applyHashScroll, 400);
    window.addEventListener("load", applyHashScroll);
    return () => {
      clearTimeout(t);
      window.removeEventListener("load", applyHashScroll);
    };
  }, []);

  return (
    <section className="bg-white pb-12">
      {status !== "cms" ? (
        <div className="mx-auto w-full max-w-360 px-6 pt-4 lg:px-10 xl:px-20">
          <p
            role="status"
            data-industries-state={status}
            className="border-t border-b border-grey-300 py-8 text-[16px] leading-6 text-slate-600"
          >
            {t(status === "empty" ? "states.empty" : "states.unavailable")}
          </p>
        </div>
      ) : (
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
        {/* Header */}
        <Stagger
          as="div"
          className="mb-8 flex flex-col justify-between gap-lg lg:flex-row lg:items-end"
          stagger={0.15}
        >
          <StaggerItem direction="start">
            <Eyebrow className="mb-4">
              {t("sectors.eyebrow")}
            </Eyebrow>
            {heading ? (
              <MaskText
                as="h2"
                className="max-w-[16ch] text-[32px] leading-[1.1] font-extrabold text-slate-900 lg:text-[36px] lg:leading-11"
                segments={[{ text: heading }]}
                amount={0.5}
                duration={0.8}
              />
            ) : null}
          </StaggerItem>
          {/* Static on purpose: no entrance animation was requested for this paragraph. */}
          {description && <p className="max-w-[460px] text-[14px] leading-5 text-slate-600">{description}</p>}
        </Stagger>

        {/* The stack */}
        <div className="flex flex-col gap-8 lg:gap-10">
          {sectors.map((s, i) => (
            <SectorCard
              key={s.id}
              sector={s}
              imageFirst={i % 2 === 0}
              tiltEnabled={tiltEnabled}
              summaryLabel={t("sectors.summaryLabel")}
            />
          ))}
        </div>
      </div>
      )}
    </section>
  );
}

function SectorCard({
  sector: s,
  imageFirst,
  tiltEnabled,
  summaryLabel,
}: {
  sector: Sector;
  imageFirst: boolean;
  tiltEnabled: boolean;
  summaryLabel: string;
}) {
  const ref = useRef<HTMLElement>(null);
  // 0 while the card's top edge is at the viewport bottom, 1 once it reaches
  // the sticky pin line (a pinned card measures at the pin line, so it holds 1
  // until the stack releases). Scroll-linked via MotionValues — no React state
  // updates per frame — so scrolling back re-tilts the card.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", `start ${PIN}px`],
  });
  const rotateX = useTransform(scrollYProgress, [0, 1], [ENTER_TILT, 0]);

  return (
    <article
      ref={ref}
      id={`sec-${s.id}`}
      style={tiltEnabled ? { perspective: PERSPECTIVE } : undefined}
      className="sector-card scroll-mt-[6.5rem] lg:sticky lg:top-[6.5rem] lg:origin-top lg:will-change-transform lg:animate-stack-recede lg:[animation-timeline:view()] lg:[animation-range:exit-crossing] motion-reduce:[animation:none]"
    >
      <motion.div
        style={
          tiltEnabled
            ? { rotateX, transformOrigin: "50% 100%", willChange: "transform" }
            : undefined
        }
        className="overflow-hidden rounded-xl border border-[#cfd8dc] bg-white shadow-[0_12px_32px_rgba(90,103,126,0.08)]"
      >
          <div
            className={`grid grid-cols-1 items-center ${imageFirst ? "lg:grid-cols-[1fr_416px]" : "lg:grid-cols-[416px_1fr]"}`}
          >
            {/* Visual */}
            <div
              className={`p-5 lg:p-[19px] ${
                !imageFirst ? "lg:order-1" : "lg:order-2"
              }`}
            >
              {s.image ? (
                <Image
                  src={s.image.src}
                  alt={s.image.alt}
                  width={378}
                  height={458}
                  // The photo is a 16:9 original shown with object-cover in a 378x458 (desktop) or
                  // full-width x 280 (mobile) box, so the visible crop needs the WHOLE image at
                  // 814 / ~130vw css px; without this the optimizer served 384/768 px variants
                  // that were upscaled ~2x on high-DPR screens.
                  sizes="(min-width: 1024px) 814px, 130vw"
                  className="h-[280px] w-full rounded-lg object-cover lg:h-[458px]"
                />
              ) : (
                // No usable CMS photo: keep the card's geometry, show no substitute art.
                <div
                  aria-hidden
                  className="h-[280px] w-full rounded-lg bg-slate-100 lg:h-[458px]"
                />
              )}
            </div>

            {/* Content */}
            <div
              className={`flex flex-col gap-6 p-7 lg:px-9 lg:py-10 ${
                !imageFirst ? "lg:order-2" : "lg:order-1"
              }`}
            >
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                  <span className="text-[16px] leading-6 font-medium tabular-nums text-slate-400">
                    {s.number}
                  </span>
                  <span className="block h-0.5 w-[49px] bg-brandblue-500" />
                </div>
                <h3 className="text-[28px] leading-9 font-extrabold text-slate-900">
                  {s.title}
                </h3>
              </div>
              {s.headline ? (
                <p className="text-[16px] leading-6 font-medium text-slate-900">{s.headline}</p>
              ) : null}
              <hr className="border-[#cfd8dc]" />
              {s.summary ? (
                <div className="flex flex-col gap-4">
                  <p className="text-[12px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-400">
                    {summaryLabel}
                  </p>
                  <p className="max-w-[721px] text-[14px] leading-5 text-[#455A64]">
                    {s.summary}
                  </p>
                </div>
              ) : null}

              {/* Tags */}
              {s.tags.length ? (
              <Stagger
                as="div"
                className="flex flex-wrap gap-x-2 gap-y-3"
                stagger={0.06}
                delayChildren={0.15}
                amount={0.6}
              >
                {s.tags.map((tag) => (
                  <StaggerItem
                    as="span"
                    key={tag}
                    distance={14}
                    duration={0.55}
                    blur={false}
                    className="inline-block rounded-full border border-[#cfd8dc] bg-white px-4 py-2.5 text-[12px] leading-4 font-medium text-slate-400 transition-colors duration-300 hover:border-brandblue-300 hover:bg-brandblue-50 hover:text-brandblue-700"
                  >
                    {tag}
                  </StaggerItem>
                ))}
              </Stagger>
              ) : null}

              {s.cta ? (
              <div>
                <Button
                  href={s.cta.href}
                  icon={ArrowRight}
                  iconPosition="right"
                  size="md"
                        iconClassName="size-5"
                        radiusClassName="rounded-md"
                  variant="primary"
                >
                  {s.cta.label}
                </Button>
              </div>
              ) : null}
            </div>
          </div>
      </motion.div>
    </article>
  );
}
