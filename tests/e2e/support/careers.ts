import { CAREERS_PAGE_FIXTURE } from "../../support/cms-stub/fixtures.mjs";
import type { Locale } from "./messages";

/**
 * The Careers stub fixture for a locale, under the English group names (the Arabic
 * groups are suffixed `Ar` in the CMS). TEST CONTENT: the live fields are empty.
 */
export function careersFixture(locale: Locale) {
  const en = CAREERS_PAGE_FIXTURE.en;
  const ar = CAREERS_PAGE_FIXTURE.ar;
  return locale === "en"
    ? en
    : {
        hero: ar.heroAr,
        capability: ar.capabilityAr,
        whyJoin: ar.whyJoinAr,
        traits: ar.traitsAr,
        closingCta: ar.closingCtaAr,
      };
}
