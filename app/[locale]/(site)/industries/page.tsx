import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/industries/hero";
import Differ from "@/components/sections/industries/differ";
import Sectors from "@/components/sections/industries/sectors";
import Cta from "@/components/sections/industries/cta";
import Faq from "@/components/sections/industries/faq";
import Clients from "@/components/sections/industries/clients";
import { getIndustriesMeta, getIndustriesPageData } from "@/lib/industries";
import { localeAlternates } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("IndustriesPage"),
    getLocale(),
  ]);
  // Title segment and description: CMS hub values first, then the approved fallback (lib/industries.ts).
  const meta = await getIndustriesMeta(locale === "ar" ? "ar" : "en");

  return {
    title: meta.title ? `${t("hero.eyebrow")} — ${meta.title}` : t("hero.eyebrow"),
    ...(meta.description ? { description: meta.description } : {}),
    alternates: await localeAlternates(locale, "/industries"),
  };
}

export default async function IndustriesPage() {
  const locale = await getLocale();
  const data = await getIndustriesPageData(locale === "ar" ? "ar" : "en");

  return (
    <main className="industries-headings overflow-x-clip">
      <Hero sectors={data.sectors} intro={data.intro} headingLead={data.headingLead} headingAccent={data.headingAccent} />
      <Differ differ={data.differ} />
      <Sectors status={data.status} sectors={data.sectors} heading={data.heading} description={data.sectorsDescription} />
      <Cta cta={data.cta} />
      <Faq faq={data.faq} />
      <Clients />
    </main>
  );
}
