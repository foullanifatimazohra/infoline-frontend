import { MENU_LABELS } from "../../support/cms-stub/fixtures.mjs";
import { CASE_STUDIES_VISIBLE } from "../../../lib/routes";
import type { Locale } from "./messages";

/**
 * The navigation menus the CMS stub serves (they mirror the production menus).
 * Menu copy is CMS content now, so e2e assertions read it from the stub fixtures
 * instead of the locale files.
 */
/** The stub still serves the Case Studies items; the site drops them while the page is hidden. */
const HIDDEN = CASE_STUDIES_VISIBLE ? [] : ["Case Studies", "Case studies", "دراسات الحالة"];
const shown = (labels: string[]) => labels.filter((l) => !HIDDEN.includes(l));
export const headerLabels = (locale: Locale): string[] => shown(MENU_LABELS[locale].header);
/**
 * Footer column titles as the site DISPLAYS them: the stub mirrors the live CMS,
 * whose last column is still "Get in Touch", and the footer shows the Figma wording
 * "Get in touch" for that exact label (lib/menu-model.ts, Figma 636:22757).
 */
const DISPLAYED_TITLE: Record<string, string> = { "Get in Touch": "Get in touch" };
/** Same for the link "Partnership inquiry" -> "Partnership enquiry" (Figma 636:19287), in that column only. */
const DISPLAYED_LINK: Record<string, string> = { "Partnership inquiry": "Partnership enquiry" };
export const footerGroups = (locale: Locale): { title: string; links: string[] }[] =>
  (MENU_LABELS[locale].groups as [string, string[]][]).map(([title, links]) => ({
    title: DISPLAYED_TITLE[title] ?? title,
    links: title === "Get in Touch" ? links.map((l) => DISPLAYED_LINK[l] ?? l) : shown(links),
  }));
export const legalLabels = (locale: Locale): string[] => MENU_LABELS[locale].legal;
