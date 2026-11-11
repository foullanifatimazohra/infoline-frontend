import { MENU_LABELS } from "../../support/cms-stub/fixtures.mjs";
import type { Locale } from "./messages";

/**
 * The navigation menus the CMS stub serves (they mirror the production menus).
 * Menu copy is CMS content now, so e2e assertions read it from the stub fixtures
 * instead of the locale files.
 */
export const headerLabels = (locale: Locale): string[] => MENU_LABELS[locale].header;
export const footerGroups = (locale: Locale): { title: string; links: string[] }[] =>
  (MENU_LABELS[locale].groups as [string, string[]][]).map(([title, links]) => ({ title, links }));
export const legalLabels = (locale: Locale): string[] => MENU_LABELS[locale].legal;
