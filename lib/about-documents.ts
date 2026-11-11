import { cleanText } from "@/lib/case-studies";
import { getCompanyProfile } from "@/lib/wp/api";
import type { CompanyProfile, CompanyProfileFile } from "@/lib/wp/types";

/**
 * About › Company documents. Both company-profile PDFs (EN and AR) come from the
 * `aboutSettings.companyProfile` options group. Nothing here invents a file, a
 * label or a size: a missing or unusable file leaves its row disabled.
 *
 * Mapping (verified against the live schema, 2026-11-11):
 *   section heading   <- sectionHeading   (AR: companyProfileAr.sectionHeadingAr)
 *   section intro     <- sectionIntro     (AR: companyProfileAr.sectionIntroAr)
 *   row title         <- profileEnLabel / profileArLabel (locale strings when empty)
 *   row meta          <- file mimeType + fileSize
 *   row link          <- profileEnFile / profileArFile .mediaItemUrl
 */

export type AboutDocumentRow = {
  key: "en" | "ar";
  /** CMS label, or null (the component then shows its locale label). */
  label: string | null;
  /** "PDF · 248 KB" from the file's own metadata; null when unknown. */
  meta: string | null;
  /** Safe public file URL, or null (row renders disabled). */
  href: string | null;
};

export type AboutDocumentsData = {
  heading: string | null;
  intro: string | null;
  rows: AboutDocumentRow[];
};

/** http(s) PDF only: no other scheme, no protocol-relative or relative URLs. */
export function resolveDocumentHref(file: CompanyProfileFile | null | undefined): string | null {
  if (!file?.url) return null;
  let url: URL;
  try {
    url = new URL(file.url.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const isPdf = file.mimeType === "application/pdf" || /\.pdf$/i.test(url.pathname);
  return isPdf ? url.href : null;
}

export function formatFileSize(bytes: number | null | undefined): string | null {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toMeta(file: CompanyProfileFile | null, href: string | null): string | null {
  if (!href) return null;
  return [file?.mimeType === "application/pdf" || /\.pdf$/i.test(href) ? "PDF" : null, formatFileSize(file?.fileSize)]
    .filter(Boolean)
    .join(" · ") || null;
}

export function toAboutDocuments(profile: CompanyProfile | null, locale: "en" | "ar"): AboutDocumentsData {
  const ar = locale === "ar";
  const row = (key: "en" | "ar"): AboutDocumentRow => {
    const part = profile?.[key];
    const href = resolveDocumentHref(part?.file);
    return { key, label: cleanText(part?.label), meta: toMeta(part?.file ?? null, href), href };
  };
  return {
    heading: cleanText(ar ? profile?.headingAr : profile?.heading),
    intro: cleanText(ar ? profile?.introAr : profile?.intro),
    rows: [row("en"), row("ar")],
  };
}

/** CMS failure or empty response -> disabled rows, locale copy; logged for the Content Team/Backend. */
export async function getAboutDocuments(
  locale: "en" | "ar",
  load: () => Promise<CompanyProfile> = getCompanyProfile,
): Promise<AboutDocumentsData> {
  try {
    return toAboutDocuments(await load(), locale);
  } catch (error) {
    console.error("[cms] company profile unavailable; document rows disabled", error);
    return toAboutDocuments(null, locale);
  }
}
