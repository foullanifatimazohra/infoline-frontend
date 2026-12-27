import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/solutions/hero";
import Catalogue from "@/components/sections/solutions/catalogue";
import PartnerCta from "@/components/sections/solutions/partner-cta";
import Faq from "@/components/sections/solutions/faq";
import Clients from "@/components/sections/solutions/clients";
import { getSolutionsMeta, getSolutionsPageData, isManagedBranchId } from "@/lib/solutions";
import { localeAlternates } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("SolutionsPage"),
    getLocale(),
  ]);
  // Headline and description are the CMS hero; absent (not invented) when the hub has none.
  const meta = await getSolutionsMeta(locale === "ar" ? "ar" : "en");

  return {
    title: meta.title ? `${t("hero.eyebrow")} — ${meta.title}` : t("hero.eyebrow"),
    ...(meta.description ? { description: meta.description } : {}),
    alternates: await localeAlternates(locale, "/solutions"),
  };
}

export default async function SolutionsPage() {
  const locale = await getLocale();
  const data = await getSolutionsPageData(locale === "ar" ? "ar" : "en");

  return (
    <main className="overflow-x-clip">
      <Hero hero={data.hero} services={data.services} managedNumber={data.managedNumber} />
      <Catalogue
        status={data.status}
        services={data.services}
        managedNumber={data.managedNumber}
        managedId={data.services.find((s) => isManagedBranchId(s.id))?.id}
        heading={data.heading}
        intro={data.intro}
      />
      <PartnerCta cta={data.partnerCta} />
      <Faq faq={data.faq} />
      <Clients />
    </main>
  );
}
