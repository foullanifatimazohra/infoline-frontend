import { ABOUT_PAGE_FIXTURE } from "../../support/cms-stub/fixtures.mjs";
import type { Locale } from "./messages";

/**
 * The About stub fixture for a locale, under the English group names (the Arabic
 * groups are suffixed `Ar` in the CMS). TEST CONTENT: the live fields are empty.
 */
export function aboutFixture(locale: Locale) {
  const en = ABOUT_PAGE_FIXTURE.en;
  const ar = ABOUT_PAGE_FIXTURE.ar;
  return locale === "en"
    ? en
    : {
        hero: ar.heroAr,
        whoWeAre: ar.whoWeAreAr,
        accountability: ar.accountabilityAr,
        scale: ar.scaleAr,
        credentials: ar.credentialsAr,
        vision: ar.visionAr,
        capability: ar.capabilityAr,
        leadership: ar.leadershipAr,
        closingCta: ar.closingCtaAr,
      };
}
