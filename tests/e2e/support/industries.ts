import { resolve } from "../../support/cms-stub/fixtures.mjs";
import type { Locale } from "./messages";

/**
 * What /[locale]/industries must show for the shared CMS stub's `full` data.
 * Derived from the fixtures (the stub is the CMS in e2e), so a spec never
 * hard-codes copy that the CMS owns.
 */
const LANGUAGE = { en: "EN", ar: "AR" } as const;

type Node = {
  title: string;
  uri: string;
  menuOrder: number | null;
  industryCoreContent: {
    industryHeadline: string;
    sectorIcon: { node: { sourceUrl: string } } | null;
    industryIntro: string;
    ctaLabel: string;
    procurementItems: { itemTitle: string }[];
  };
};

export function expectedIndustries(locale: Locale, variant = "full") {
  const nodes = resolve("Industries", { language: LANGUAGE[locale] }, variant).industries.nodes as Node[];
  const hub = resolve("Hubs", {}, "full").industriesHubSettings;
  const h = locale === "ar" ? hub.industriesHubAr : hub.industriesHub;
  const ar = locale === "ar";
  const differ = (ar ? h.differAr : h.differ) as { heading: string; description: string; items: { title: string; description: string }[] };
  const faq = (ar ? h.faqAr : h.faq) as { heading: string; items: { question: string; answer: string }[] };
  return {
    titles: nodes.map((n) => n.title),
    headlines: nodes.map((n) => n.industryCoreContent.industryHeadline),
    icons: nodes.map((n) => n.industryCoreContent.sectorIcon?.node.sourceUrl ?? null),
    menuOrders: nodes.map((n) => n.menuOrder),
    headingLead: (ar ? h.hubHeadingLeadAr : h.hubHeadingLead) as string,
    headingAccent: (ar ? h.hubHeadingAccentAr : h.hubHeadingAccent) as string,
    differ,
    faq,
    summaries: nodes.map((n) => n.industryCoreContent.industryIntro),
    tags: nodes.map((n) => n.industryCoreContent.procurementItems.map((p) => p.itemTitle)),
    ctaLabels: nodes.map((n) => n.industryCoreContent.ctaLabel),
    slugs: nodes.map((n) => n.uri.split("/").filter(Boolean).pop() as string),
    intro: (ar ? h.hubIntroAr : h.hubIntro) as string,
    heading: (ar ? h.hubHeadingAr : h.hubHeading) as string,
    ctaHeading: (ar ? h.ctaHeadingAr : h.ctaHeading) as string,
    ctaDescription: (ar ? h.ctaDescriptionAr : h.ctaDescription) as string,
    ctaLabel: (ar ? h.ctaLabelAr : h.ctaLabel) as string,
  };
}
