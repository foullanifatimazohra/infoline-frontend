import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/case-studies/hero";
import Chapters from "@/components/sections/case-studies/chapters";
import Cta from "@/components/sections/case-studies/cta";
import { getCaseStudiesMeta, getCaseStudiesPageData } from "@/lib/case-studies";
import ThemedNotFound, { notFoundMetadata } from "@/components/sections/not-found";
import { CASE_STUDIES_VISIBLE } from "@/lib/routes";
import { localeAlternates } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  if (!CASE_STUDIES_VISIBLE) return notFoundMetadata();
  const [t, locale] = await Promise.all([
    getTranslations("CaseStudiesPage"),
    getLocale(),
  ]);
  // Headline and description are the CMS hub values; absent (not invented) when the hub has none.
  const { headline, intro: description } = await getCaseStudiesMeta(locale === "ar" ? "ar" : "en");

  return {
    title: headline ? `${t("hero.eyebrow")} — ${headline}` : t("hero.eyebrow"),
    ...(description ? { description } : {}),
    alternates: await localeAlternates(locale, "/case-studies"),
  };
}

export default async function CaseStudiesPage() {
  if (!CASE_STUDIES_VISIBLE) return <ThemedNotFound />;
  const locale = await getLocale();
  const data = await getCaseStudiesPageData(locale === "ar" ? "ar" : "en");

  return (
    <main className="overflow-x-clip">
      <Hero headingLead={data.headingLead} headingAccent={data.headingAccent} intro={data.intro} movement={data.movement} />
      <Chapters status={data.status} chapters={data.chapters} />
      <Cta cta={data.cta} />
    </main>
  );
}
