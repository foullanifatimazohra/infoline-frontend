import { getLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import Image from "next/image";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { Eyebrow, sectionTitle } from "./shared";
import GlowCard from "./glow-card";
import { getHomeCapabilities } from "@/lib/home";
import { getHomeSettingsSafe } from "@/lib/home-settings";

/**
 * Section 3 — "Everything your operation needs." Dark capability grid.
 * Figma layout: two wide cards, then rows of three. The grid is 6 columns so
 * that holds for any count: the first two items span 3, the rest span 2.
 */
export default async function WhatWeDo() {
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  const [{ items: list }, { settings }] = await Promise.all([getHomeCapabilities(locale), getHomeSettingsSafe(locale)]);
  const copy = settings.whatWeDo;
  // No CMS solutions (empty or failed): omit the section rather than show static ones.
  if (!list.length) return null;
  // Nine cards (Figma Home AFTER 636:22628) are a uniform 3x3 grid; other counts keep the two-wide-cards layout.
  const uniform = list.length % 3 === 0;

  return (
    <section className="relative isolate overflow-hidden bg-ink py-20 text-white sm:py-24 lg:pt-20 lg:pb-32">
      <div className="mx-auto w-full max-w-360 px-6 md:px-12 lg:px-20">
        {(copy.eyebrow || copy.title || copy.description) && (
          <Stagger as="div" className="mx-auto flex max-w-[655px] flex-col items-center text-center" stagger={0.12}>
            {copy.eyebrow && (
              <StaggerItem distance={24}>
                <Eyebrow tone="dark">{copy.eyebrow}</Eyebrow>
              </StaggerItem>
            )}
            {copy.title && (
              <StaggerItem as="h2" className={`mt-6 ${sectionTitle} font-medium`}>
                {copy.title}
              </StaggerItem>
            )}
            {copy.description && (
              <StaggerItem as="p" className="mt-6 max-w-[536px] text-[15px] leading-6 text-slate-100 sm:text-[16px]">
                {copy.description}
              </StaggerItem>
            )}
          </Stagger>
        )}

        <Stagger
          as="ul"
          className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:mt-16 lg:grid-cols-6 lg:gap-6"
          stagger={0.08}
          amount={0.15}
        >
          {list.map((item, i) => (
            <StaggerItem
              as="li"
              key={item.id}
              className={!uniform && i < 2 ? "lg:col-span-3" : "lg:col-span-2"}
            >
              <GlowCard className="h-full rounded-[20px]">
                <Link
                  href={item.href}
                  className="group relative flex h-full min-h-[196px] flex-col rounded-[20px] border border-white/8 bg-[#1d262b]/60 p-6 backdrop-blur-md transition-[border-color,box-shadow,transform] duration-500 [transition-timing-function:cubic-bezier(.16,1,.3,1)] hover:-translate-y-1 hover:border-brandblue-500/45 hover:shadow-[0_44px_90px_-30px_rgba(21,122,172,0.35)] focus-visible:outline-2 focus-visible:outline-brandblue-400 sm:p-8"
                >
                  {item.icon && (
                    // CMS icons are cross-origin PNGs: a CSS mask needs CORS headers the
                    // media host does not send, so they render as an image instead.
                    <Image
                      src={item.icon}
                      alt=""
                      width={36}
                      height={36}
                      aria-hidden
                      className="size-9 object-contain transition-transform duration-500 [transition-timing-function:cubic-bezier(.34,1.56,.64,1)] group-hover:scale-110 group-hover:-rotate-6"
                    />
                  )}
                  <h3 className="mt-5 text-[22px] leading-9 font-extrabold transition-colors duration-300 group-hover:text-brandblue-500 sm:text-[28px]">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-2 max-w-[42ch] text-[15px] leading-6 text-slate-100 sm:text-[16px]">
                      {item.description}
                    </p>
                  )}
                </Link>
              </GlowCard>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
