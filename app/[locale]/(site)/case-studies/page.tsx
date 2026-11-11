import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/case-studies/hero";
import Chapters from "@/components/sections/case-studies/chapters";
import Cta from "@/components/sections/case-studies/cta";
import { getCaseStudiesIntro, getCaseStudiesPageData } from "@/lib/case-studies";
import { localeAlternates } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("CaseStudiesPage"),
    getLocale(),
  ]);
  // Description is the CMS hub intro; absent (not invented) when the hub has none.
  const description = await getCaseStudiesIntro(locale === "ar" ? "ar" : "en");

  return {
    title: `${t("hero.eyebrow")} — ${t("hero.titleLead")} ${t("hero.titleAccent")}`,
    ...(description ? { description } : {}),
    alternates: await localeAlternates(locale, "/case-studies"),
  };
}

export default async function CaseStudiesPage() {
  const locale = await getLocale();
  const data = await getCaseStudiesPageData(locale === "ar" ? "ar" : "en");

  return (
    <main className="overflow-x-clip">
      <Hero intro={data.intro} movement={data.movement} />
      <Chapters status={data.status} chapters={data.chapters} />
      <Cta cta={data.cta} />
    </main>
  );
}
