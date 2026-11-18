import { useTranslations } from "next-intl";
import Image from "next/image";
import { PillButton } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import type { CareersHero } from "@/lib/careers-page";

/**
 * Careers hero — full-bleed office photo under an ink wash, centred copy and
 * the "View open roles" button dropping the reader to the vacancies table.
 *
 * Eyebrow, title, description and the photo come from the CMS
 * (`careersPage.hero`); an empty field is omitted. The photo is the only image
 * field: when the CMS has none, the approved decorative backdrop stays so the ink
 * wash and glow keep their frame. The button is a fixed UI control.
 */
export default function Hero({ data }: { data: CareersHero }) {
  const t = useTranslations("CareersPage");

  return (
    <section className="relative overflow-hidden lg:h-[640px]">
      {/* Background photo + dark wash */}
      <Image
        src={data.image?.src ?? "/assets/careers/hero-bg.svg"}
        alt=""
        fill
        priority
        aria-hidden
        sizes="100vw"
        data-testid="careers-hero-image"
        className="object-cover object-center"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-ink/85 bg-[radial-gradient(ellipse_60%_55%_at_50%_18%,rgba(28,151,212,0.28),transparent_70%)]"
      />

      <div className="relative mx-auto flex h-full min-h-160 w-full max-w-360 flex-col items-center px-6 pb-20 pt-32 text-center lg:min-h-0 lg:pb-16 lg:pt-20">
        <Stagger
          as="div"
          className="flex flex-col items-center justify-center h-full"
          stagger={0.14}
          delayChildren={0.05}
          amount={0.3}
        >
          {data.eyebrow && (
            <StaggerItem className="mb-5" distance={32}>
              <span className="flex items-center gap-4 text-[13px] uppercase leading-4 tracking-[1.5px] text-[#74C0E7]">
                {data.eyebrow}
              </span>
            </StaggerItem>
          )}

          {data.title && (
            <MaskText
              as="h1"
              className="flex max-w-[665px] items-center justify-center text-center text-[40px] font-black leading-[1.17] text-white lg:text-[48px] lg:leading-14"
              segments={[{ text: data.title }]}
              stagger={0.05}
              duration={0.9}
            />
          )}

          {data.description && (
            <StaggerItem
              as="p"
              className="mt-6 max-w-[641px] text-center text-[16px] leading-7 text-[#CFD8DC] lg:text-[18px]"
            >
              {data.description}
            </StaggerItem>
          )}

          {/* Button wrapper — div:margin, padding-top 40px */}
          <StaggerItem className="flex flex-col items-start pt-10">
            <PillButton href={t("hero.cta.href")} size="lg">
              {t("hero.cta.label")}
            </PillButton>
          </StaggerItem>
        </Stagger>
      </div>
    </section>
  );
}
