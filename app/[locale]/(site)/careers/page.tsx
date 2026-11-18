import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/careers/hero";
import Capability from "@/components/sections/careers/capability";
import Learn from "@/components/sections/careers/learn";
import Traits from "@/components/sections/careers/traits";
import Vacancies from "@/components/sections/careers/vacancies";
import Cta from "@/components/sections/careers/cta";
import { getCareersPageSafe } from "@/lib/careers-page";
import { loadVacancies } from "@/lib/careers-vacancies";
import { localeAlternates } from "@/lib/site";
import { getQueryClient } from "@/providers/query-client/get-query-client";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("CareersPage"),
    getLocale(),
  ]);
  const { content } = await getCareersPageSafe(locale === "ar" ? "ar" : "en");
  const { eyebrow, title, description } = content.hero;

  // Title and description come from the CMS hero; the page name is the only
  // locale string, used when the CMS has no title yet. No CMS description means
  // no description tag (the root layout's default applies).
  return {
    title: title ? (eyebrow ? `${eyebrow} — ${title}` : title) : (eyebrow ?? t("meta.title")),
    ...(description ? { description } : {}),
    alternates: await localeAlternates(locale, "/careers"),
  };
}

export default async function CareersPage() {
  const locale = await getLocale();
  const lang = locale === "ar" ? "ar" : "en";
  const [{ status, content }, vacancies] = await Promise.all([
    getCareersPageSafe(lang),
    loadVacancies(getQueryClient(), lang),
  ]);

  return (
    <main data-careers-page={status} className="overflow-x-clip">
      <Hero data={content.hero} />
      <Capability data={content.capability} />
      <Learn data={content.whyJoin} />
      <Traits data={content.traits} />
      <Vacancies result={vacancies} />
      <Cta data={content.closingCta} />
    </main>
  );
}
