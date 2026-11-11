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
  industryCoreContent: {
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
  return {
    titles: nodes.map((n) => n.title),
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
