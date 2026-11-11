import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/industries/hero";
import Differ from "@/components/sections/industries/differ";
import Sectors from "@/components/sections/industries/sectors";
import Cta from "@/components/sections/industries/cta";
import Faq from "@/components/sections/industries/faq";
import Clients from "@/components/sections/industries/clients";
import { getIndustriesIntro, getIndustriesPageData } from "@/lib/industries";
import { localeAlternates } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("IndustriesPage"),
    getLocale(),
  ]);
  // Description is the CMS hub intro; absent (not invented) when the hub has none.
  const description = await getIndustriesIntro(locale === "ar" ? "ar" : "en");

  return {
    title: `${t("hero.eyebrow")} — ${t("hero.titleLead")} ${t("hero.titleAccent")}`,
    ...(description ? { description } : {}),
    alternates: await localeAlternates(locale, "/industries"),
  };
}

export default async function IndustriesPage() {
  const locale = await getLocale();
  const data = await getIndustriesPageData(locale === "ar" ? "ar" : "en");

  return (
    <main className="industries-headings overflow-x-clip">
      <Hero sectors={data.sectors} intro={data.intro} />
      <Differ />
      <Sectors status={data.status} sectors={data.sectors} heading={data.heading} />
      <Cta cta={data.cta} />
      <Faq />
      <Clients />
    </main>
  );
}
