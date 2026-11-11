import { getLocale, getTranslations } from "next-intl/server";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { Eyebrow } from "./shared";
import IndustryCards from "./industry-cards";
import { getHomeIndustries } from "@/lib/home";

/**
 * Section 4 — "If you think in sectors, start here instead."
 * Header is server-rendered; the expanding card rail is a client island.
 */
export default async function Industries() {
  const [t, locale] = await Promise.all([getTranslations("HomeV1.industries"), getLocale()]);
  const { items: list } = await getHomeIndustries(locale === "ar" ? "ar" : "en");
  // No CMS industries (empty or failed): omit the section rather than show static ones.
  if (!list.length) return null;

  return (
    <section className="bg-white py-20 text-[#1a1a1c] sm:py-24 lg:py-25">
      <div className="mx-auto w-full max-w-360 px-6 md:px-12 lg:px-20">
        <Stagger as="div" className="max-w-[907px]" stagger={0.12}>
          <StaggerItem direction="start" distance={24}>
            <Eyebrow>{t("eyebrow")}</Eyebrow>
          </StaggerItem>
          <StaggerItem as="h2" direction="start" className="mt-5 text-[28px] leading-9 font-extrabold tracking-normal text-[#263238] sm:text-[32px] sm:leading-10 lg:text-[36px] lg:leading-[44px]">
            {t("title")}
          </StaggerItem>
          <StaggerItem
            as="p"
            direction="start"
            className="mt-3 max-w-[819px] text-[15px] leading-6 text-slate-700 sm:text-[16px]"
          >
            {t("description")}
          </StaggerItem>
        </Stagger>

        <div className="mt-10 lg:mt-11">
          <IndustryCards items={list} exploreLabel={t("exploreLabel")} />
        </div>
      </div>
    </section>
  );
}
