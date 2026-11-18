import { resolve } from "../../support/cms-stub/fixtures.mjs";
import type { Locale } from "./messages";

/**
 * What /[locale]/solutions must show for the shared CMS stub's data. Derived
 * from the fixtures (the stub is the CMS in e2e), so a spec never hard-codes
 * copy that the CMS owns.
 */
const LANGUAGE = { en: "EN", ar: "AR" } as const;

type Node = {
  title: string;
  uri: string;
  menuOrder: number | null;
  solutionContent: {
    serviceFamily: string;
    serviceHeadline: string;
    serviceSummary: string;
    problemStatement: string;
    ctaLabel: string;
    ctaUrl: string;
    services: { service: string | null }[];
  };
};

type Button = { primaryLabel: string; primaryUrl: string; secondaryLabel: string; secondaryUrl: string };
type Hero = Button & { titleLead: string; titleAccent: string; description: string };
type Partner = Button & { heading: string; description: string };
type Faq = { heading: string; items: { question: string; answer: string }[] };

/**
 * `variant` picks the stub data variant for the lists (the Hubs fixture is always `full`).
 * `serverOrder` applies the stub's MENU_ORDER emulation, so a spec can compare the page
 * with what WPGraphQL would return.
 */
export function expectedSolutions(locale: Locale, variant = "full") {
  const nodes = resolve("Solutions", { language: LANGUAGE[locale] }, variant).solutions.nodes as Node[];
  const hub = resolve("Hubs", {}, "full").solutionsSettings;
  const ar = locale === "ar";
  const hero = (ar ? hub.solutionsHubAr.heroAr : hub.solutionsHubSettings.hero) as Hero;
  const partner = (ar ? hub.solutionsHubAr.partnerCtaAr : hub.solutionsHubSettings.partnerCta) as Partner;
  const faq = (ar ? hub.solutionsHubAr.faqAr : hub.solutionsHubSettings.faq) as Faq;
  return {
    titles: nodes.map((n) => n.title),
    families: nodes.map((n) => n.solutionContent.serviceFamily),
    headlines: nodes.map((n) => n.solutionContent.serviceHeadline),
    summaries: nodes.map((n) => n.solutionContent.serviceSummary),
    paragraphs: nodes.map((n) => n.solutionContent.problemStatement.split(/\r?\n/).filter((l) => l.trim())),
    tags: nodes.map((n) => n.solutionContent.services.flatMap((s) => (s.service ? [s.service] : []))),
    ctaLabels: nodes.map((n) => n.solutionContent.ctaLabel),
    ctaUrls: nodes.map((n) => n.solutionContent.ctaUrl),
    slugs: nodes.map((n) => decodeURIComponent(n.uri.split("/").filter(Boolean).pop() as string)),
    menuOrders: nodes.map((n) => n.menuOrder),
    heading: (ar ? hub.solutionsHubAr.solutionsHeadingAr : hub.solutionsHubSettings.solutionsHeading) as string,
    intro: (ar ? hub.solutionsHubAr.solutionsIntroAr : hub.solutionsHubSettings.solutionsIntro) as string,
    hero,
    partner,
    faq,
  };
}
