import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Hero from "@/components/sections/about/hero";
import WhoWeAre from "@/components/sections/about/who-we-are";
import Accountability from "@/components/sections/about/accountability";
import Scale from "@/components/sections/about/scale";
import Credentials from "@/components/sections/about/credentials";
import Vision from "@/components/sections/about/vision";
import Capability from "@/components/sections/about/capability";
import Leadership from "@/components/sections/about/leadership";
import Documents from "@/components/sections/about/documents";
import Cta from "@/components/sections/about/cta";
import { localeAlternates } from "@/lib/site";
import { getAboutDocuments } from "@/lib/about-documents";
import { getAboutPageSafe } from "@/lib/about-page";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([
    getTranslations("AboutPage"),
    getLocale(),
  ]);
  const { content } = await getAboutPageSafe(locale === "ar" ? "ar" : "en");
  const { eyebrow, title, description } = content.hero;

  // Title and description come from the CMS hero; the page name is the only
  // locale string, used when the CMS has no title yet. No CMS description means
  // no description tag (the root layout's default applies).
  return {
    title: title ? (eyebrow ? `${eyebrow} — ${title}` : title) : (eyebrow ?? t("meta.title")),
    ...(description ? { description } : {}),
    alternates: await localeAlternates(locale, "/about"),
  };
}

export default async function AboutPage() {
  const locale = await getLocale();
  const lang = locale === "ar" ? "ar" : "en";
  const [{ status, content }, documents] = await Promise.all([
    getAboutPageSafe(lang),
    getAboutDocuments(lang),
  ]);

  return (
    <main data-about-page={status} className="overflow-x-clip">
      <Hero data={content.hero} />
      <WhoWeAre data={content.whoWeAre} />
      <Accountability data={content.accountability} />
      <Scale data={content.scale} />
      <Credentials data={content.credentials} />
      <Vision data={content.vision} />
      <Capability data={content.capability} />
      <Leadership data={content.leadership} />
      <Documents data={documents} />
      <Cta data={content.closingCta} />
    </main>
  );
}
