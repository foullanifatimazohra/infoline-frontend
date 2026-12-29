import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import LegalPageView from "@/components/sections/legal/legal-page";
import { legalDescription, loadLegalPage } from "@/lib/legal-pages";
import { localeAlternates } from "@/lib/site";

const SLUG = "terms-and-conditions";

// A CMS failure throws (error boundary); a missing page/translation is a real 404.
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const result = await loadLegalPage(SLUG, locale === "ar" ? "ar" : "en");
  if (result.kind !== "ok") return { title: "Infoline", robots: { index: false, follow: true } };
  return {
    title: `${result.page.title} — ${locale === "ar" ? "إنفولاين" : "Infoline"}`,
    description: legalDescription(result.page.html),
    alternates: await localeAlternates(locale, `/${SLUG}`),
  };
}

export default async function LegalRoute() {
  const locale = await getLocale();
  const result = await loadLegalPage(SLUG, locale === "ar" ? "ar" : "en");
  if (result.kind !== "ok") notFound();
  return <LegalPageView page={result.page} slug={SLUG} />;
}
