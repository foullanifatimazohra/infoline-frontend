import { Eyebrow } from "@/components/sections/home-1/shared";
import { useTranslations } from "next-intl";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";

/**
 * Contact hero: headline on the start side, route framing copy on the end side.
 * The Figma's banner below them was removed at the client's request (item 15).
 */
export default function Hero() {
  const t = useTranslations("ContactPage");

  return (
    <section className="bg-white pt-28 pb-16 lg:pt-[141px] lg:pb-20">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <Stagger as="div" stagger={0.12} amount={0.3}>
          <div className="grid gap-8 lg:grid-cols-[1fr_524px] lg:items-end lg:gap-20">
            <div>
              <StaggerItem className="mb-6">
                <Eyebrow>
                  {t("hero.eyebrow")}
                </Eyebrow>
              </StaggerItem>
              <MaskText
                as="h1"
                className="max-w-[495px] text-[32px] font-black leading-[1.1] text-slate-900 lg:text-[36px] lg:leading-11"
                segments={[
                  { text: t("hero.titleLead") },
                  { text: t("hero.titleAccent") },
                ]}
                orchestrated
                stagger={0.08}
                duration={0.95}
              />
            </div>
            <StaggerItem
              as="p"
              className="max-w-[524px] text-[16px] leading-6 text-slate-600 lg:text-start"
            >
              {t("hero.description")}
            </StaggerItem>
          </div>
        </Stagger>
      </div>
    </section>
  );
}
