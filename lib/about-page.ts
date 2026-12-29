import { APPROVED_LEADERSHIP, previewLeadership } from "@/lib/about-leadership-fallback";
import { cache } from "react";
import {
  getAboutPage,
  type RawAboutLanguage,
  type RawAboutMedia,
  type RawAboutPage,
  type WpLocale,
} from "@/lib/wp/api";
import { resolveMenuTarget } from "@/lib/menu-model";
import enMessages from "@/locales/en.json";
import arMessages from "@/locales/ar.json";

/**
 * Server-side About page content (ACF options page `aboutSettings`, EN
 * `aboutPage` / AR `aboutPageAr`). Covers the nine business-content sections:
 * Hero, Who we are, Accountability, Scale, Credentials, Vision, Capability,
 * Leadership and the closing CTA. (Company documents have their own loader,
 * `lib/about-documents.ts`.)
 *
 * The CMS mapping has no static values: a field the CMS has not filled maps to
 * `null` (or an empty list). `getAboutPageSafe` then completes missing fields
 * from the approved fallback of the same language ("Static fallback" below);
 * an element is omitted only when neither has a value. Arabic never borrows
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
 * docs/backend/about-page-handoff.md (Credentials copy, ...).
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
/** Biography as plain-text blocks, so paragraph and list boundaries survive without any HTML. */
export type AboutBioBlock = { type: "paragraph"; text: string } | { type: "list"; items: string[] };
/** Grouping value, explicit from the CMS or inferred from the role. `ceo` is not a third section: it is the Executive group's centred lead. */
export type AboutLeadershipRole = "board" | "ceo" | "executive";
export type AboutMember = {
  name: string;
  role: string | null;
  bio: AboutBioBlock[] | null;
  group?: AboutLeadershipRole;
  photo: AboutImage | null;
  /** The photo is a Figma export that already carries the blue disc and ring (fallback portraits only). */
  composed?: boolean;
  /**
   * The photo is an approved transparent cut-out (157:172, at least 471×516) to be
   * set into the site's disc and ring. See `isCutout`.
   */
  cutout?: boolean;
};
/** One labelled box. A presentation layout, not a record of governance appointments. */
export type AboutLeadershipGroup = {
  key: "board" | "executive";
  /** Set by the Preview fallback; otherwise the component uses the locale label. */
  label?: string;
  /** Shown centred on its own row above `members` (the CEO). */
  lead?: AboutMember;
  members: AboutMember[];
};
export type AboutLeadership = {
  heading: string | null;
  intro: string | null;
  members: AboutMember[];
  groups?: AboutLeadershipGroup[];
  /** The CMS asked for the whole section to be hidden. */
  hidden?: boolean;
};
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
  kind: "missing" | "invalid-url" | "invalid-image" | "invalid-video" | "duplicate-ceo";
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

const ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", hellip: "…",
};

/** One pass only, so `&amp;lt;` stays the text `&lt;`. */
const decodeEntities = (value: string): string =>
  value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name: string) => {
    if (name[0] !== "#") return ENTITIES[name.toLowerCase()] ?? match;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
  });

const BLOCK_TAGS = /^(p|div|h[1-6]|blockquote|section|article|table|tr)$/;

/**
 * Untrusted CMS biography (WYSIWYG HTML or plain text) to plain-text blocks.
 * No markup survives: the result is only ever rendered as React text. Nested
 * lists are flattened into their parent list.
 */
export function toBiography(value: string | null | undefined): AboutBioBlock[] | null {
  const source = (value ?? "").replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, "");
  // In HTML a source line break is just a space; in plain text it ends the paragraph.
  const html = /<\/?(p|br|ul|ol|li|div)\b/i.test(source);
  const blocks: AboutBioBlock[] = [];
  let buffer = "";
  let inItem = false;
  let list: string[] | null = null;
  const flush = () => {
    const out = decodeEntities(buffer).replace(/\s+/g, " ").trim();
    buffer = "";
    if (!out) return;
    if (!inItem) {
      list = null;
      blocks.push({ type: "paragraph", text: out });
      return;
    }
    if (!list) blocks.push({ type: "list", items: (list = []) });
    list.push(out);
  };

  for (const token of source.split(/(<\/?[a-z][^>]*>)/i)) {
    const tag = /^<(\/?)([a-z][a-z0-9]*)/i.exec(token);
    if (!tag) {
      const lines = html ? [token] : token.split(/\r?\n/);
      lines.forEach((line, i) => {
        if (i > 0) flush();
        buffer += line;
      });
      continue;
    }
    const closing = tag[1] === "/";
    const name = tag[2].toLowerCase();
    if (name === "li") {
      flush();
      inItem = !closing;
    } else if (name === "ul" || name === "ol") {
      flush();
      inItem = false;
      list = null;
    } else if (name === "br" || BLOCK_TAGS.test(name)) {
      // Inside a list item these only separate words: the item stays one entry.
      if (inItem) buffer += " ";
      else flush();
    }
  }
  flush();
  return blocks.length ? blocks : null;
}

/** ACF select: WPGraphQL returns a list of choices; a plain string is accepted too. */
function toLeadershipRole(value: string[] | string | null | undefined): AboutLeadershipRole | null {
  const v = text(Array.isArray(value) ? value[0] : value)?.toLowerCase();
  return v === "board" || v === "ceo" || v === "executive" ? v : null;
}

/**
 * Comparison form of a role title, for classification only (the displayed role is
 * never changed). Case, spacing and punctuation are ignored; Arabic diacritics,
 * tatweel and Alef variants are unified.
 */
function normalizeRole(role: string | null): string {
  return (role ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]|\p{Cf}/gu, "")
    .replace(/[\u0622\u0623\u0625\u0671]/g, "\u0627")
    .replace(/\./g, "")
    .replace(/[\p{P}\s]+/gu, " ")
    .trim();
}

/*
 * Whole titles only, never substrings: "Chief Strategist, CEO Office", "Deputy CEO"
 * or "Finance Director" must not match.
 */
const titles = (...roles: string[]) => new Set(roles.map(normalizeRole));
const CHAIR_TITLES = titles(
  "Chairman", "Chairperson", "Chair of the Board", "Board Chairman",
  "رئيس مجلس الإدارة", "رئيسة مجلس الإدارة",
);
const BOARD_TITLES = titles(
  "Board Member", "Member of the Board", "Board Director", "Vice Chairman", "Vice Chairperson",
  "عضو مجلس الإدارة", "عضوة مجلس الإدارة", "نائب رئيس مجلس الإدارة", "نائبة رئيس مجلس الإدارة",
);
const CEO_TITLES = titles(
  "CEO", "Chief Executive Officer",
  "الرئيس التنفيذي", "رئيس تنفيذي", "الرئيسة التنفيذية", "رئيسة تنفيذية",
);

/**
 * A valid CMS `group` wins; otherwise the role decides. Unknown and empty roles go
 * to the executive group (a layout default, not verified membership).
 */
function leadershipGroupOf({ group, role }: Pick<AboutMember, "group" | "role">): AboutLeadershipRole {
  if (group) return group;
  const title = normalizeRole(role);
  if (CHAIR_TITLES.has(title) || BOARD_TITLES.has(title)) return "board";
  return CEO_TITLES.has(title) ? "ceo" : "executive";
}

/** The CEO row: the first explicit `ceo`, else the first member whose role says so. */
function findCeo(members: AboutMember[]): AboutMember | undefined {
  return members.find((m) => m.group === "ceo") ?? members.find((m) => leadershipGroupOf(m) === "ceo");
}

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

/**
 * The editor marked the media item as a cut-out and its size fits the portrait frame.
 * Transparency itself is not checked: the flag is the approval. Anything else, including
 * missing metadata, keeps the regular circular photo.
 */
function isCutout(media: RawAboutMedia | undefined): boolean {
  const { width, height } = media?.node?.mediaDetails ?? {};
  return (
    media?.node?.portrait?.photoIsCutout === true &&
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width! >= 471 &&
    height! >= 516 &&
    width! * 172 === height! * 157
  );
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
  const ungrouped: number[] = [];
  const rows = new Map<AboutMember, number>();
  (lead?.members ?? []).forEach((row, i) => {
    const name = text(row?.name);
    const role = text(row?.role);
    const bio = toBiography(row?.bio);
    const group = toLeadershipRole(row?.group);
    const photo = toImage(row?.photo, `leadership.members[${i}].photo`, issues, name ?? "");
    if (!name && !role && !bio && !photo) return;
    if (!name) {
      issues.push({ field: `leadership.members[${i}].name`, kind: "missing" });
      return;
    }
    if (!photo && !issues.some((x) => x.field === `leadership.members[${i}].photo`)) {
      issues.push({ field: `leadership.members[${i}].photo`, kind: "missing" });
    }
    if (!group) ungrouped.push(i);
    const member: AboutMember = {
      name,
      role,
      bio,
      photo,
      ...(group ? { group } : {}),
      ...(photo && isCutout(row?.photo) ? { cutout: true } : {}),
    };
    rows.set(member, i);
    members.push(member);
  });
  // Only a half-grouped list is a content problem; with no groups at all the roles decide.
  if (ungrouped.length < members.length) {
    ungrouped.forEach((i) => issues.push({ field: `leadership.members[${i}].group`, kind: "missing" }));
  }
  // One CEO takes the dedicated row; any other is shown with the executives and reported.
  const ceo = findCeo(members);
  members
    .filter((m) => m !== ceo && leadershipGroupOf(m) === "ceo")
    .forEach((m) => issues.push({ field: `leadership.members[${rows.get(m)}].group`, kind: "duplicate-ceo" }));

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
      leadership: {
        heading: text(lead?.heading),
        intro: plain(lead?.intro),
        members,
        // Anything set other than false / empty hides: an unexpected value must not publish people.
        ...(lead?.hideSection ? { hidden: true } : {}),
      },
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

/* ------------------------------ Static fallback ----------------------------- */

/**
 * Approved fallback (owner direction 2026-12-01: CMS first, static fallback per
 * field). Copy: `AboutPage.fallback` (Figma About AFTER 636:23110; Arabic from
 * the accepted pre-CMS copy 468c4c2^). Media: the pre-CMS hero video, the Figma
 * Who-we-are Union export and the credential badges.
 * Sources (PM direction 2026-12-01: Figma is the only source): English copy is
 * the Figma AFTER text; Arabic is previously accepted pre-CMS copy only (Figma
 * has no Arabic), and is left empty where none exists (a listed translation gap).
 *
 * Not covered (statistics and personal information stay CMS-only until approved):
 * - Scale: Figma still holds "Lorem Ipsum" and the figures (1,400+, 68, 6M, 400+)
 *   need client verification (CT-05).
 * - Capability figures (80%+, 100%, 45): heading and intro only.
 * - Leadership: names, titles and portraits (personal information; the Figma
 *   names differ from the previously published ones).
 */
type AboutFallbackCopy = {
  hero: { eyebrow: string; title: string; description: string };
  whoWeAre: { heading: string; paragraphs: string[]; imageAlt: string };
  accountability: { heading: string; intro: string; items: string[] };
  credentials: {
    heading: string;
    description: string;
    items: { title: string; issuer: string; logoAlt: string }[];
  };
  vision: { heading: string; statement: string; pillars: { title: string; description: string }[] };
  capability: { heading: string; intro: string; items: { value: string; label: string }[] };
  closingCta: { heading: string; description: string; primaryLabel: string; secondaryLabel: string };
};

const ABOUT_FALLBACK_MEDIA = {
  heroVideo: { src: "/assets/flying-birds.webm", type: "video/webm" },
  // Figma About AFTER Union 636:23188, exported directly from Figma at 2x (gap columns edge-filled).
  whoWeAreImage: "/assets/about/who-we-are.webp",
  badges: ["/assets/about/badge1.svg", "/assets/about/badge2.svg"],
  primaryHref: "/contact",
  secondaryHref: "/solutions",
} as const;

export function toAboutFallback(copy: AboutFallbackCopy): AboutPageContent {
  const cta = (label: string, href: string): AboutCta | null => (text(label) ? { label: label.trim(), href } : null);
  return {
    hero: {
      eyebrow: text(copy.hero.eyebrow),
      title: text(copy.hero.title),
      description: text(copy.hero.description),
      poster: null,
      video: { ...ABOUT_FALLBACK_MEDIA.heroVideo },
    },
    whoWeAre: {
      heading: text(copy.whoWeAre.heading),
      paragraphs: copy.whoWeAre.paragraphs.filter((p) => text(p)),
      highlights: [],
      image: { src: ABOUT_FALLBACK_MEDIA.whoWeAreImage, alt: copy.whoWeAre.imageAlt.trim() },
    },
    accountability: {
      heading: text(copy.accountability.heading),
      intro: text(copy.accountability.intro),
      items: copy.accountability.items.filter((t) => text(t)).map((title) => ({ title, description: null })),
    },
    scale: EMPTY_ABOUT_PAGE.scale,
    credentials: {
      heading: text(copy.credentials.heading),
      description: text(copy.credentials.description),
      items: copy.credentials.items.map((item, i) => ({
        title: text(item.title),
        issuer: text(item.issuer),
        description: null,
        logo: ABOUT_FALLBACK_MEDIA.badges[i] ? { src: ABOUT_FALLBACK_MEDIA.badges[i], alt: item.logoAlt } : null,
      })),
    },
    vision: {
      heading: text(copy.vision.heading),
      statement: text(copy.vision.statement),
      pillars: copy.vision.pillars.filter((p) => text(p.title)),
    },
    capability: {
      heading: text(copy.capability.heading),
      intro: text(copy.capability.intro),
      items: copy.capability.items.filter((f) => text(f.value) && text(f.label)),
    },
    leadership: EMPTY_ABOUT_PAGE.leadership,
    closingCta: {
      heading: text(copy.closingCta.heading),
      description: text(copy.closingCta.description),
      primary: cta(copy.closingCta.primaryLabel, ABOUT_FALLBACK_MEDIA.primaryHref),
      secondary: cta(copy.closingCta.secondaryLabel, ABOUT_FALLBACK_MEDIA.secondaryHref),
    },
  };
}

const list = <T,>(cms: T[], fb: T[]): T[] => (cms.length > 0 ? cms : fb);

/**
 * Field-level merge: every CMS value wins; a missing one takes the fallback.
 * Lists are replaced only when the CMS has none (never merged), so CMS records
 * and fallback rows cannot mix or duplicate.
 */
export function withAboutFallback(cms: AboutPageContent, fb: AboutPageContent): AboutPageContent {
  return {
    hero: {
      eyebrow: cms.hero.eyebrow ?? fb.hero.eyebrow,
      title: cms.hero.title ?? fb.hero.title,
      description: cms.hero.description ?? fb.hero.description,
      // Poster and video are one media pair: a CMS poster or video keeps the CMS pair.
      ...(cms.hero.video || cms.hero.poster
        ? { poster: cms.hero.poster, video: cms.hero.video }
        : { poster: fb.hero.poster, video: fb.hero.video }),
    },
    whoWeAre: {
      heading: cms.whoWeAre.heading ?? fb.whoWeAre.heading,
      paragraphs: list(cms.whoWeAre.paragraphs, fb.whoWeAre.paragraphs),
      highlights: cms.whoWeAre.highlights,
      image: cms.whoWeAre.image ?? fb.whoWeAre.image,
    },
    accountability: {
      heading: cms.accountability.heading ?? fb.accountability.heading,
      intro: cms.accountability.intro ?? fb.accountability.intro,
      // A CMS intro already carries the four points (Arabic does), so the static
      // list would repeat them.
      items: cms.accountability.intro ? cms.accountability.items : list(cms.accountability.items, fb.accountability.items),
    },
    scale: cms.scale,
    credentials: {
      heading: cms.credentials.heading ?? fb.credentials.heading,
      description: cms.credentials.description ?? fb.credentials.description,
      items: list(cms.credentials.items, fb.credentials.items),
    },
    vision: {
      heading: cms.vision.heading ?? fb.vision.heading,
      statement: cms.vision.statement ?? fb.vision.statement,
      pillars: list(cms.vision.pillars, fb.vision.pillars),
    },
    capability: {
      heading: cms.capability.heading ?? fb.capability.heading,
      intro: cms.capability.intro ?? fb.capability.intro,
      items: list(cms.capability.items, fb.capability.items),
    },
    leadership: cms.leadership,
    closingCta: {
      heading: cms.closingCta.heading ?? fb.closingCta.heading,
      description: cms.closingCta.description ?? fb.closingCta.description,
      primary: cms.closingCta.primary ?? fb.closingCta.primary,
      secondary: cms.closingCta.secondary ?? fb.closingCta.secondary,
    },
  };
}

const ABOUT_FALLBACK: Record<WpLocale, AboutPageContent> = {
  en: toAboutFallback(enMessages.AboutPage.fallback as AboutFallbackCopy),
  ar: toAboutFallback(arMessages.AboutPage.fallback as AboutFallbackCopy),
};

export function aboutFallback(locale: WpLocale): AboutPageContent {
  return ABOUT_FALLBACK[locale];
}

/**
 * One read per render pass shared by `generateMetadata` and the page (React
 * `cache`); the Next data cache behind `wpFetch` handles the rest. `status` and
 * `issues` describe the CMS alone; `content` is completed by the fallback.
 */
export const getAboutPageSafe = cache(async (locale: WpLocale = "en"): Promise<AboutPageResult> => {
  const result = await loadAboutPage(locale);
  const content = withAboutFallback(result.content, aboutFallback(locale));
  return { ...result, content: { ...content, leadership: resolveLeadership(result, locale) } };
});

/**
 * Two boxes: Board (chair first, then source order) and Executive, with the CEO
 * (`findCeo`) as its lead and everyone else in source order. Each member is placed on
 * their own (explicit group, else role); nobody is dropped or repeated.
 */
function groupLeadership(members: AboutMember[]): Pick<AboutLeadership, "members" | "groups"> {
  const isChair = (m: AboutMember) => Number(CHAIR_TITLES.has(normalizeRole(m.role)));
  const board = members.filter((m) => leadershipGroupOf(m) === "board").sort((a, b) => isChair(b) - isChair(a));
  const lead = findCeo(members);
  const executives = members.filter((m) => m !== lead && leadershipGroupOf(m) !== "board");
  const groups: AboutLeadershipGroup[] = [];
  if (board.length) groups.push({ key: "board", members: board });
  if (lead || executives.length) groups.push({ key: "executive", ...(lead ? { lead } : {}), members: executives });
  return { members: [], groups };
}

/**
 * Leadership: one source of people per language, never mixed.
 * 1. CMS `hideSection`: nothing, whatever fallback exists.
 * 2. CMS members, when there is at least one usable one.
 * 3. The approved fallback of the same language (empty until client approval).
 *    Not used when the CMS request failed: visibility is unknown then, so hidden
 *    or departed people must not come back.
 * 4. The Preview-only Figma list (English, never Production). It still applies on a
 *    CMS failure to keep Demo unchanged; it goes away with the approved content.
 * Heading and intro fall back per field through the same sources.
 */
export function resolveLeadership(
  { status, content }: Pick<AboutPageResult, "status" | "content">,
  locale: WpLocale,
  approved: AboutLeadership | null = APPROVED_LEADERSHIP[locale],
  preview: AboutLeadership = previewLeadership(locale),
): AboutLeadership {
  const cms = content.leadership;
  if (cms.hidden) return { heading: null, intro: null, members: [], hidden: true };
  const fallback = status === "error" ? null : approved;
  const heading = cms.heading ?? fallback?.heading ?? preview.heading;
  const intro = cms.intro ?? fallback?.intro ?? preview.intro;
  const people = cms.members.length ? cms.members : (fallback?.members ?? []);
  if (people.length) return { heading, intro, ...groupLeadership(people) };
  return { heading, intro, members: [], ...(preview.groups ? { groups: preview.groups } : {}) };
}
