import { cache } from "react";
import {
  getAboutPage,
  type RawAboutLanguage,
  type RawAboutMedia,
  type RawAboutPage,
  type WpLocale,
} from "@/lib/wp/api";
import { resolveMenuTarget } from "@/lib/menu-model";

/**
 * Server-side About page content (ACF options page `aboutSettings`, EN
 * `aboutPage` / AR `aboutPageAr`). Covers the nine business-content sections:
 * Hero, Who we are, Accountability, Scale, Credentials, Vision, Capability,
 * Leadership and the closing CTA. (Company documents have their own loader,
 * `lib/about-documents.ts`.)
 *
 * There is NO static fallback: a field the CMS has not filled maps to `null`
 * (or an empty list) and the component omits that element. Arabic never borrows
 * English values. Section frames and decoration always render.
 *
 * The result separates the situations the Content Team and Backend care about:
 * - `status: "error"`  the CMS request failed (nothing is known about content);
 * - `status: "empty"`  the CMS answered but no field of this language is filled;
 * - `status: "ok"`     at least one field is filled;
 * - `issues`           per-field problems in otherwise usable content: a field
 *                      left empty that its partner needs (`missing`), a CTA whose
 *                      URL cannot be used (`invalid-url`), or media that cannot be
 *                      rendered (`invalid-image` / `invalid-video`).
 *
 * Contract shapes the design needs but the CMS cannot express are documented in
 * docs/backend/about-page-handoff.md (Leadership groups, Credentials copy, ...).
 */

export type AboutImage = { src: string; alt: string };
export type AboutVideo = { src: string; type: string | null };
export type AboutCta = { label: string; href: string };

export type AboutHero = {
  eyebrow: string | null;
  title: string | null;
  description: string | null;
  poster: AboutImage | null;
  video: AboutVideo | null;
};
export type AboutWhoWeAre = {
  heading: string | null;
  paragraphs: string[];
  highlights: string[];
  image: AboutImage | null;
};
export type AboutTitled = { title: string; description: string | null };
export type AboutAccountability = { heading: string | null; intro: string | null; items: AboutTitled[] };
export type AboutFigure = { value: string; label: string };
export type AboutScale = { heading: string | null; description: string | null; items: AboutFigure[] };
export type AboutCredential = {
  title: string | null;
  issuer: string | null;
  description: string | null;
  logo: AboutImage | null;
};
export type AboutCredentials = { heading: string | null; description: string | null; items: AboutCredential[] };
export type AboutVision = { heading: string | null; statement: string | null; pillars: AboutTitled[] };
/**
 * Capability figures. The contract's repeater is `{title, description}`; the
 * design shows a figure + caption, so `title` is the figure and `description`
 * its caption (see the handoff).
 */
export type AboutCapability = { heading: string | null; intro: string | null; items: AboutFigure[] };
export type AboutMember = { name: string; role: string | null; bio: string | null; photo: AboutImage | null };
export type AboutLeadership = { heading: string | null; intro: string | null; members: AboutMember[] };
export type AboutClosingCta = {
  heading: string | null;
  description: string | null;
  primary: AboutCta | null;
  secondary: AboutCta | null;
};

export type AboutPageContent = {
  hero: AboutHero;
  whoWeAre: AboutWhoWeAre;
  accountability: AboutAccountability;
  scale: AboutScale;
  credentials: AboutCredentials;
  vision: AboutVision;
  capability: AboutCapability;
  leadership: AboutLeadership;
  closingCta: AboutClosingCta;
};

export type AboutPageIssue = {
  /** Contract path in the English group naming, e.g. `closingCta.primaryUrl`, `leadership.members[2].photo`. */
  field: string;
  kind: "missing" | "invalid-url" | "invalid-image" | "invalid-video";
};

export type AboutPageResult = {
  status: "ok" | "empty" | "error";
  content: AboutPageContent;
  issues: AboutPageIssue[];
};

const text = (value: string | null | undefined): string | null => {
  const trimmed = value?.replace(/ /g, " ").trim();
  return trimmed ? trimmed : null;
};

/** Plain text of a field that may hold WYSIWYG HTML: tags are dropped, never rendered. */
const plain = (value: string | null | undefined): string | null =>
  text(
    value
      ?.replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&"),
  );

const paragraphs = (value: string | null | undefined): string[] =>
  (plain(value) ?? "")
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

/** The host `next/image` is configured for (the CMS endpoint's). */
function cmsHost(): string | null {
  try {
    const endpoint = process.env.NEXT_PUBLIC_WPGRAPHQL_ENDPOINT;
    return endpoint ? new URL(endpoint).host.toLowerCase() : null;
  } catch {
    return null;
  }
}

function mediaUrl(media: RawAboutMedia | undefined): { url: string; node: NonNullable<NonNullable<RawAboutMedia>["node"]> } | null {
  const node = media?.node;
  const url = text(node?.mediaItemUrl) ?? text(node?.sourceUrl);
  return node && url ? { url, node } : null;
}

function parseUrl(value: string): URL | null {
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

const VIDEO_EXT = /\.(mp4|webm|ogv|mov|m4v)$/i;

/** http(s) image on the CMS host (the only remote host `next/image` accepts). */
function toImage(media: RawAboutMedia | undefined, field: string, issues: AboutPageIssue[], altFallback = ""): AboutImage | null {
  const m = mediaUrl(media);
  if (!m) return null;
  const url = parseUrl(m.url);
  const mime = text(m.node.mimeType);
  const usable =
    url !== null &&
    (url.protocol === "https:" || url.protocol === "http:") &&
    url.host.toLowerCase() === cmsHost() &&
    (!mime || mime.startsWith("image/"));
  if (!url || !usable) {
    issues.push({ field, kind: "invalid-image" });
    return null;
  }
  return { src: url.href, alt: text(m.node.altText) ?? altFallback };
}

function toVideo(media: RawAboutMedia | undefined, field: string, issues: AboutPageIssue[]): AboutVideo | null {
  const m = mediaUrl(media);
  if (!m) return null;
  const url = parseUrl(m.url);
  const mime = text(m.node.mimeType);
  const usable =
    url !== null &&
    (url.protocol === "https:" || url.protocol === "http:") &&
    (mime ? mime.startsWith("video/") : VIDEO_EXT.test(url.pathname));
  if (!url || !usable) {
    issues.push({ field, kind: "invalid-video" });
    return null;
  }
  return { src: url.href, type: mime };
}

function toCta(
  label: string | null | undefined,
  url: string | null | undefined,
  field: string,
  issues: AboutPageIssue[],
): AboutCta | null {
  const l = text(label);
  const u = text(url);
  if (!l && !u) return null;
  if (!l) {
    issues.push({ field: `${field}Label`, kind: "missing" });
    return null;
  }
  if (!u) {
    issues.push({ field: `${field}Url`, kind: "missing" });
    return null;
  }
  const target = resolveMenuTarget(u);
  if (target.kind === "none") {
    issues.push({ field: `${field}Url`, kind: "invalid-url" });
    return null;
  }
  return { label: l, href: target.href };
}

/** Titled repeater rows: a row without a title is reported; a fully empty row is just empty. */
function toTitled(
  raw: readonly { title?: string | null; description?: string | null }[] | null | undefined,
  field: string,
  issues: AboutPageIssue[],
): AboutTitled[] {
  const out: AboutTitled[] = [];
  (raw ?? []).forEach((row, i) => {
    const title = text(row?.title);
    const description = plain(row?.description);
    if (!title && !description) return;
    if (!title) {
      issues.push({ field: `${field}[${i}].title`, kind: "missing" });
      return;
    }
    out.push({ title, description });
  });
  return out;
}

function toFigures(
  raw: readonly { a: string | null | undefined; b: string | null | undefined }[] | null | undefined,
  field: [string, string],
  issues: AboutPageIssue[],
): AboutFigure[] {
  const out: AboutFigure[] = [];
  (raw ?? []).forEach((row, i) => {
    const value = text(row?.a);
    const label = text(row?.b);
    if (!value && !label) return;
    if (!value) issues.push({ field: `${field[0]}[${i}]`, kind: "missing" });
    if (!label) issues.push({ field: `${field[1]}[${i}]`, kind: "missing" });
    if (value && label) out.push({ value, label });
  });
  return out;
}

export const EMPTY_ABOUT_PAGE: AboutPageContent = {
  hero: { eyebrow: null, title: null, description: null, poster: null, video: null },
  whoWeAre: { heading: null, paragraphs: [], highlights: [], image: null },
  accountability: { heading: null, intro: null, items: [] },
  scale: { heading: null, description: null, items: [] },
  credentials: { heading: null, description: null, items: [] },
  vision: { heading: null, statement: null, pillars: [] },
  capability: { heading: null, intro: null, items: [] },
  leadership: { heading: null, intro: null, members: [] },
  closingCta: { heading: null, description: null, primary: null, secondary: null },
};

/** Pure mapping of one language's raw groups. Exported for tests. */
export function toAboutPage(raw: RawAboutLanguage | null | undefined): {
  content: AboutPageContent;
  issues: AboutPageIssue[];
} {
  const issues: AboutPageIssue[] = [];
  const hero = raw?.hero;
  const who = raw?.whoWeAre;
  const acc = raw?.accountability;
  const scale = raw?.scale;
  const cred = raw?.credentials;
  const vision = raw?.vision;
  const cap = raw?.capability;
  const lead = raw?.leadership;
  const cta = raw?.closingCta;

  const credentialItems: AboutCredential[] = [];
  (cred?.items ?? []).forEach((row, i) => {
    const item: AboutCredential = {
      title: text(row?.title),
      issuer: text(row?.issuer),
      description: plain(row?.description),
      logo: toImage(row?.logo, `credentials.items[${i}].logo`, issues, [text(row?.title), text(row?.issuer)].filter(Boolean).join(" — ")),
    };
    if (!item.title && !item.issuer && !item.description && !item.logo) return;
    // The design shows the badge artwork only: a credential with no usable logo has nothing to draw.
    if (!item.logo && !issues.some((x) => x.field === `credentials.items[${i}].logo`)) {
      issues.push({ field: `credentials.items[${i}].logo`, kind: "missing" });
    }
    credentialItems.push(item);
  });

  const members: AboutMember[] = [];
  (lead?.members ?? []).forEach((row, i) => {
    const name = text(row?.name);
    const role = text(row?.role);
    const bio = plain(row?.bio);
    const photo = toImage(row?.photo, `leadership.members[${i}].photo`, issues, name ?? "");
    if (!name && !role && !bio && !photo) return;
    if (!name) {
      issues.push({ field: `leadership.members[${i}].name`, kind: "missing" });
      return;
    }
    if (!photo && !issues.some((x) => x.field === `leadership.members[${i}].photo`)) {
      issues.push({ field: `leadership.members[${i}].photo`, kind: "missing" });
    }
    members.push({ name, role, bio, photo });
  });

  return {
    issues,
    content: {
      hero: {
        eyebrow: text(hero?.eyebrow),
        title: text(hero?.title),
        description: plain(hero?.description),
        poster: toImage(hero?.poster, "hero.poster", issues),
        video: toVideo(hero?.video, "hero.video", issues),
      },
      whoWeAre: {
        heading: text(who?.heading),
        paragraphs: paragraphs(who?.body),
        highlights: (who?.highlights ?? []).map((h) => text(h?.text)).filter((h): h is string => Boolean(h)),
        image: toImage(who?.image, "whoWeAre.image", issues),
      },
      accountability: {
        heading: text(acc?.heading),
        intro: plain(acc?.intro),
        items: toTitled(acc?.items, "accountability.items", issues),
      },
      scale: {
        heading: text(scale?.heading),
        description: plain(scale?.description),
        items: toFigures(
          scale?.items?.map((r) => ({ a: r?.value, b: r?.label })),
          ["scale.items.value", "scale.items.label"],
          issues,
        ),
      },
      credentials: { heading: text(cred?.heading), description: plain(cred?.description), items: credentialItems },
      vision: {
        heading: text(vision?.heading),
        statement: plain(vision?.statement),
        pillars: toTitled(vision?.pillars, "vision.pillars", issues),
      },
      capability: {
        heading: text(cap?.heading),
        intro: plain(cap?.intro),
        // title = the figure, description = its caption (contract has no value/label pair here).
        items: toFigures(
          cap?.items?.map((r) => ({ a: r?.title, b: plain(r?.description) })),
          ["capability.items.title", "capability.items.description"],
          issues,
        ),
      },
      leadership: { heading: text(lead?.heading), intro: plain(lead?.intro), members },
      closingCta: {
        heading: text(cta?.heading),
        description: plain(cta?.description),
        primary: toCta(cta?.primaryLabel, cta?.primaryUrl, "closingCta.primary", issues),
        secondary: toCta(cta?.secondaryLabel, cta?.secondaryUrl, "closingCta.secondary", issues),
      },
    },
  };
}

const filled = (c: AboutPageContent): boolean => {
  const { hero, whoWeAre, accountability, scale, credentials, vision, capability, leadership, closingCta } = c;
  return Boolean(
    hero.eyebrow ||
      hero.title ||
      hero.description ||
      hero.poster ||
      hero.video ||
      whoWeAre.heading ||
      whoWeAre.paragraphs.length ||
      whoWeAre.highlights.length ||
      whoWeAre.image ||
      accountability.heading ||
      accountability.intro ||
      accountability.items.length ||
      scale.heading ||
      scale.description ||
      scale.items.length ||
      credentials.heading ||
      credentials.description ||
      credentials.items.length ||
      vision.heading ||
      vision.statement ||
      vision.pillars.length ||
      capability.heading ||
      capability.intro ||
      capability.items.length ||
      leadership.heading ||
      leadership.intro ||
      leadership.members.length ||
      closingCta.heading ||
      closingCta.description ||
      closingCta.primary ||
      closingCta.secondary,
  );
};

export function mapAboutPage(raw: RawAboutPage, locale: WpLocale): AboutPageResult {
  const { content, issues } = toAboutPage(locale === "ar" ? raw.ar : raw.en);
  return { status: filled(content) ? "ok" : "empty", content, issues };
}

export async function loadAboutPage(
  locale: WpLocale = "en",
  deps: { fetchAbout: typeof getAboutPage } = { fetchAbout: getAboutPage },
): Promise<AboutPageResult> {
  try {
    return mapAboutPage(await deps.fetchAbout(), locale);
  } catch (error) {
    console.error("[cms] about page unavailable; sections render without content", error);
    return { status: "error", content: EMPTY_ABOUT_PAGE, issues: [] };
  }
}

/**
 * One read per render pass shared by `generateMetadata` and the page (React
 * `cache`); the Next data cache behind `wpFetch` handles the rest.
 */
export const getAboutPageSafe = cache((locale: WpLocale = "en") => loadAboutPage(locale));
