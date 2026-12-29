import { SITE_NAME } from "@/lib/site";

/**
 * schema.org JSON-LD builders. They only restate what the page already shows
 * (CMS values or the approved locale copy); no claim is made here that is not
 * visible on the site. Pure.
 */
type JsonLdData = Record<string, unknown>;

const CONTEXT = "https://schema.org";
const organizationId = (siteUrl: string) => `${siteUrl}/#organization`;

export function organizationJsonLd(o: {
  siteUrl: string;
  legalName: string | null | undefined;
  email: string;
  phone: string;
  address: string;
  socialUrls: string[];
}): JsonLdData {
  return {
    "@context": CONTEXT,
    "@type": "Organization",
    "@id": organizationId(o.siteUrl),
    name: SITE_NAME,
    ...(o.legalName ? { legalName: o.legalName } : {}),
    url: o.siteUrl,
    logo: `${o.siteUrl}/apple-touch-icon.png`,
    email: o.email,
    telephone: o.phone,
    address: o.address,
    ...(o.socialUrls.length ? { sameAs: o.socialUrls } : {}),
  };
}

export function servicesJsonLd(o: {
  siteUrl: string;
  pageUrl: string;
  services: { id: string; title: string; summary: string | null }[];
}): JsonLdData | null {
  if (!o.services.length) return null;
  return {
    "@context": CONTEXT,
    "@type": "ItemList",
    itemListElement: o.services.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      item: {
        "@type": "Service",
        name: s.title,
        ...(s.summary ? { description: s.summary } : {}),
        url: `${o.pageUrl}#cat-${encodeURIComponent(s.id)}`,
        provider: { "@id": organizationId(o.siteUrl) },
      },
    })),
  };
}

export function faqJsonLd(faq: { items: { question: string; answer: string }[] } | null): JsonLdData | null {
  if (!faq?.items.length) return null;
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    mainEntity: faq.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
