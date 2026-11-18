import { useTranslations } from "next-intl";
import Image from "next/image";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import type { CareersTraits } from "@/lib/careers-page";

/** Decorative pill glyphs (the contract has no icon field), drawn in order. */
const GLYPHS = [1, 2, 3, 4, 5, 6].map((n) => ({
  src: `/assets/careers/services/${n}.svg`,
  size: n === 4 ? 16 : 20,
}));

/**
 * "What we look for" — outlined trait pills with icons, wrapping freely exactly
 * like the design's loose pill cloud.
 *
 * Heading and pill labels (`items[].title`) come from the CMS
 * (`careersPage.traits`); the eyebrow is the fixed UI label. A pill shows its
 * title only: `intro` and `items[].description` have no slot in the approved
 * design (see the handoff). The glyphs are decoration drawn in order because the
 * contract has no icon field.
 */
export default function Traits({ data }: { data: CareersTraits }) {
  const t = useTranslations("CareersPage");
  const items = data.items;

  return (
    <section className="bg-white pb-20 lg:pb-24">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <Stagger
          as="div"
          className="flex flex-col items-start"
          stagger={0.1}
          delayChildren={0.05}
          amount={0.3}
        >
          <StaggerItem className="mb-5" distance={24}>
            <Eyebrow>
              {t("traits.eyebrow")}
            </Eyebrow>
          </StaggerItem>

          {data.heading && (
            <MaskText
              as="h2"
              className="max-w-[766px] text-[32px] leading-[1.1] font-extrabold lg:text-[36px] lg:leading-11 text-ink"
              segments={[{ text: data.heading }]}
              stagger={0.05}
              duration={0.85}
            />
          )}

          {items.length > 0 && (
          <Stagger
            as="ul"
            className="mt-10 flex max-w-[1278px] flex-wrap gap-6"
            stagger={0.07}
            delayChildren={0.1}
            amount={0.2}
          >
            {items.map((item, i) => {
              const glyph = GLYPHS[i % GLYPHS.length];
              return (
                <StaggerItem
                  as="li"
                  key={`${i}-${item.title}`}
                  distance={24}
                  className="group box-border flex flex-none cursor-default items-center gap-4 rounded-full border border-[#cfd8dc] py-5 ps-6 pe-7 transition-colors duration-200 hover:border-brandblue-200 hover:bg-[#F3FAFD]"
                >
                  <span className="relative flex size-7 flex-none items-center justify-center">
                    <Image
                      src={glyph.src}
                      height={glyph.size}
                      width={glyph.size}
                      className="object-contain transition-transform duration-200 [&_path]:fill-brandblue-500"
                      alt=""
                      aria-hidden
                    />
                  </span>
                  <h3 className="items-center text-wrap text-[20px] leading-6 font-medium text-slate-700">
                    {item.title}
                  </h3>
                </StaggerItem>
              );
            })}
          </Stagger>
          )}
        </Stagger>
      </div>
    </section>
  );
}
