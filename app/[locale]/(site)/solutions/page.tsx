import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/solutions/hero";
import Catalogue from "@/components/sections/solutions/catalogue";
import PartnerCta from "@/components/sections/solutions/partner-cta";
import Faq from "@/components/sections/solutions/faq";
import Clients from "@/components/sections/solutions/clients";
import { getSolutionsPageData } from "@/lib/solutions";
import { localeAlternates } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("SolutionsPage"),
    getLocale(),
  ]);

  return {
    title: `${t("hero.eyebrow")} — ${t("hero.titleLead")} ${t("hero.titleAccent")}`,
    description: t("hero.description"),
    alternates: await localeAlternates(locale, "/solutions"),
  };
}

export default async function SolutionsPage() {
  const locale = await getLocale();
  const data = await getSolutionsPageData(locale === "ar" ? "ar" : "en");

  return (
    <main className="overflow-x-clip">
      <Hero services={data.services} managedNumber={data.managedNumber} />
      <Catalogue
        status={data.status}
        services={data.services}
        managedNumber={data.managedNumber}
        heading={data.heading}
        intro={data.intro}
      />
      <PartnerCta />
      <Faq />
      <Clients />
    </main>
  );
}
