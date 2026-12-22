import type { AboutLeadership, AboutMember } from "@/lib/about-page";
import { isPreviewContentAllowed } from "@/lib/preview-content";

/**
 * Figma About AFTER Leadership (636:23302 heading, 636:23303 intro; Board
 * 636:23321, CEO 636:23413, executives 636:23372). Names, titles and portraits are
 * copied from the Figma text layers and portrait groups, never inferred.
 *
 * PREVIEW ONLY. Names, titles and portraits are personal information that still
 * await Management / HR approval (CT-05). The owner authorised showing them for
 * visual review; that is not publication approval, so the fallback is exposed only
 * through `previewLeadership`, which is closed on Production and on unknown
 * environments (lib/preview-content.ts). English only: Figma has no Arabic.
 *
 * Grouping is written out here. CMS records are grouped by `resolveLeadership`
 * (explicit `group`, else the role).
 */
const portrait = (slug: string, name: string): AboutMember["photo"] => ({
  // 157x172 Figma export of the portrait group: blue disc, ring and cut-out already composed.
  src: `/assets/about/leadership/${slug}.webp`,
  alt: name,
});

const member = (slug: string, name: string, role: string): AboutMember => ({
  name,
  role,
  bio: null,
  photo: portrait(slug, name),
  composed: true,
});

export const LEADERSHIP_FALLBACK: AboutLeadership = {
  heading: "Leadership",
  intro: "A Board and executive team who set the direction and keep delivery close to clients, people and the market",
  members: [],
  groups: [
    {
      key: "board",
      label: "Board of Directors",
      members: [
        member("mohammed-al-abdullatif", "Mohammed Al Abdullatif", "Chairman"),
        member("bushra-al-balushi", "Bushra Al Balushi", "Board Member"),
        member("bakhit-kashoob", "Bakhit Kashoob", "Board Member"),
        member("saif-al-abri", "Saif Al Abri", "Board Member"),
        member("ibrahim-al-harthi", "Ibrahim Al Harthi", "Board Member"),
      ],
    },
    {
      key: "executive",
      label: "Executive Leadership",
      lead: member("hamed-al-ghabshi", "Hamed Al Ghabshi", "Chief Executive Officer"),
      members: [
        member("qiraat-bhaamla", "Qiraat Bhaamla", "Finance Director"),
        member("gamal-abdelkader", "Gamal Abdelkader", "Operations Director"),
        member("muadh-al-omairi", "Muadh Al Omairi", "VP, Business Development"),
        member("mohammed-el-badri", "Dr. Mohammed El Badri", "Chief Strategist, CEO Office"),
      ],
    },
  ],
};

/**
 * Approved (publishable) fallback per language, used by `resolveLeadership` when
 * the CMS answers without usable members. Both stay empty until the client
 * approves the content; then each is a flat member list with a `group` value.
 */
export const APPROVED_LEADERSHIP: Record<"en" | "ar", AboutLeadership | null> = { en: null, ar: null };

const NONE: AboutLeadership = { heading: null, intro: null, members: [] };

/** The fallback for an authorised Preview, English only; nothing otherwise. */
export function previewLeadership(locale: "en" | "ar", allowed: boolean = isPreviewContentAllowed()): AboutLeadership {
  return locale === "en" && allowed ? LEADERSHIP_FALLBACK : NONE;
}
