import { resolve } from "../../support/cms-stub/fixtures.mjs";
import type { Locale } from "./messages";

/**
 * What /[locale]/case-studies must show for the shared CMS stub's `full` data.
 * Derived from the fixtures (the stub is the CMS in e2e), so a spec never
 * hard-codes copy that the CMS owns.
 */
const LANGUAGE = { en: "EN", ar: "AR" } as const;
const placeholder = (v: string | null | undefined) => !v?.trim() || /^\[[^\]]*\]$/.test(v.trim());

type Node = {
  title: string;
  caseStudyCoreContent: {
    featuredResult: string | null;
    resultMetric: string | null;
    clientName: string | null;
    results: { measure: string | null; after: string | null }[];
    relatedServices: { nodes: { title: string }[] } | null;
  };
};

export function expectedCaseStudies(locale: Locale) {
  const nodes = resolve("CaseStudies", { language: LANGUAGE[locale] }, "full").caseStudies.nodes as Node[];
  const hub = resolve("Hubs", {}, "full").caseStudiesSettings;
  const h = locale === "ar" ? hub.caseStudiesHubAr : hub.caseStudiesHub;
  const ar = locale === "ar";
  return {
    titles: nodes.map((n) => n.title),
    clients: nodes.map((n) => n.caseStudyCoreContent.clientName as string),
    /** Hero rows: featured result + metric, template placeholders skipped, at most three. */
    movement: nodes
      .filter((n) => !placeholder(n.caseStudyCoreContent.featuredResult) && !placeholder(n.caseStudyCoreContent.resultMetric))
      .slice(0, 3)
      .map((n) => ({
        value: n.caseStudyCoreContent.featuredResult as string,
        title: n.caseStudyCoreContent.resultMetric as string,
        subtitle: n.caseStudyCoreContent.relatedServices?.nodes[0]?.title ?? null,
      })),
    /** Every result's headline number, in page order. */
    resultValues: nodes.flatMap((n) => n.caseStudyCoreContent.results.map((r) => r.after as string)),
    resultsPerChapter: nodes.map((n) => n.caseStudyCoreContent.results.length),
    intro: (ar ? h.hubIntroAr : h.hubIntro) as string,
    cta: {
      heading: (ar ? h.ctaHeadingAr : h.ctaHeading) as string,
      description: (ar ? h.ctaDescriptionAr : h.ctaDescription) as string,
      label: (ar ? h.ctaLabelAr : h.ctaLabel) as string,
      url: (ar ? h.ctaUrlAr : h.ctaUrl) as string,
    },
  };
}
