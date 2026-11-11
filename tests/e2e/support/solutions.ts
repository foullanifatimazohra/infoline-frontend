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
  solutionContent: {
    heroSupportingDescription: string;
    problemStatement: string;
    ctaLabel: string;
    ctaUrl: string;
    services: { service: string | null }[];
  };
};

export function expectedSolutions(locale: Locale, variant = "full") {
  const nodes = resolve("Solutions", { language: LANGUAGE[locale] }, variant).solutions.nodes as Node[];
  const hub = resolve("Hubs", {}, "full").solutionsSettings;
  const ar = locale === "ar";
  return {
    titles: nodes.map((n) => n.title),
    summaries: nodes.map((n) => n.solutionContent.heroSupportingDescription),
    paragraphs: nodes.map((n) => n.solutionContent.problemStatement.split(/\r?\n/).filter((l) => l.trim())),
    tags: nodes.map((n) => n.solutionContent.services.flatMap((s) => (s.service ? [s.service] : []))),
    ctaLabels: nodes.map((n) => n.solutionContent.ctaLabel),
    ctaUrls: nodes.map((n) => n.solutionContent.ctaUrl),
    slugs: nodes.map((n) => decodeURIComponent(n.uri.split("/").filter(Boolean).pop() as string)),
    heading: (ar ? hub.solutionsHubAr.solutionsHeadingAr : hub.solutionsHubSettings.solutionsHeading) as string,
    intro: (ar ? hub.solutionsHubAr.solutionsIntroAr : hub.solutionsHubSettings.solutionsIntro) as string,
  };
}
