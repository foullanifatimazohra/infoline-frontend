import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/careers/hero";
import Capability from "@/components/sections/careers/capability";
import Learn from "@/components/sections/careers/learn";
import Traits from "@/components/sections/careers/traits";
import Vacancies from "@/components/sections/careers/vacancies";
import Cta from "@/components/sections/careers/cta";
import { loadVacancies } from "@/lib/careers-vacancies";
import { localeAlternates } from "@/lib/site";
import { getQueryClient } from "@/providers/query-client/get-query-client";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("CareersPage"),
    getLocale(),
  ]);

  return {
    title: `${t("hero.eyebrow")} — ${t("hero.title")}`,
    description: t("hero.description"),
    alternates: await localeAlternates(locale, "/careers"),
  };
}

export default async function CareersPage() {
  const locale = await getLocale();
  const vacancies = await loadVacancies(
    getQueryClient(),
    locale === "ar" ? "ar" : "en",
  );

  return (
    <main className="overflow-x-clip">
      <Hero />
      <Capability />
      <Learn />
      <Traits />
      <Vacancies result={vacancies} />
      <Cta />
    </main>
  );
}
