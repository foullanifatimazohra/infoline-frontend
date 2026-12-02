import { describe, expect, it } from "vitest";
import { LEADERSHIP_FALLBACK, previewLeadership } from "@/lib/about-leadership-fallback";
import { withLeadershipPreview, EMPTY_ABOUT_PAGE } from "@/lib/about-page";
import { isPreviewContentAllowed } from "@/lib/preview-content";

const board = LEADERSHIP_FALLBACK.groups![0];
const exec = LEADERSHIP_FALLBACK.groups![1];

describe("Leadership Figma fallback (inventory)", () => {
  it("Board of Directors: Chairman + four Board Members, in Figma order", () => {
    expect(board.label).toBe("Board of Directors");
    expect(board.members.map((m) => [m.name, m.role])).toEqual([
      ["Mohammed Al Abdullatif", "Chairman"],
      ["Bushra Al Balushi", "Board Member"],
      ["Bakhit Kashoob", "Board Member"],
      ["Saif Al Abri", "Board Member"],
      ["Ibrahim Al Harthi", "Board Member"],
    ]);
  });

  it("Executive Leadership: CEO on his own row, then four executives", () => {
    expect(exec.label).toBe("Executive Leadership");
    expect([exec.lead?.name, exec.lead?.role]).toEqual(["Hamed Al Ghabshi", "Chief Executive Officer"]);
    expect(exec.members.map((m) => [m.name, m.role])).toEqual([
      ["Qiraat Bhaamla", "Finance Director"],
      ["Gamal Abdelkader", "Operations Director"],
      ["Muadh Al Omairi", "VP, Business Development"],
      ["Dr. Mohammed El Badri", "Chief Strategist, CEO Office"],
    ]);
  });

  it("ten distinct members, each with its own portrait file", () => {
    const all = [...board.members, exec.lead!, ...exec.members];
    expect(all).toHaveLength(10);
    expect(new Set(all.map((m) => m.name)).size).toBe(10);
    expect(new Set(all.map((m) => m.photo?.src)).size).toBe(10);
    expect(all.every((m) => m.composed && m.photo?.src.startsWith("/assets/about/leadership/"))).toBe(true);
  });
});

describe("Preview-only visibility", () => {
  it("English authorised Preview shows it; Arabic never", () => {
    expect(previewLeadership("en", true)).toBe(LEADERSHIP_FALLBACK);
    expect(previewLeadership("ar", true).groups).toBeUndefined();
  });

  it("is closed on Production, on unknown Vercel environments and on a self-hosted production build", () => {
    expect(isPreviewContentAllowed("production", "production")).toBe(false);
    expect(isPreviewContentAllowed("staging", "development")).toBe(false);
    expect(isPreviewContentAllowed(undefined, "production")).toBe(false);
    expect(previewLeadership("en", isPreviewContentAllowed("production", "production"))).toEqual({ heading: null, intro: null, members: [] });
  });

  it("is open on Vercel preview / development and on local non-production runs", () => {
    expect(isPreviewContentAllowed("preview", "production")).toBe(true);
    expect(isPreviewContentAllowed("development", "development")).toBe(true);
    expect(isPreviewContentAllowed(undefined, "development")).toBe(true);
  });
});

describe("withLeadershipPreview (CMS precedence)", () => {
  const preview = LEADERSHIP_FALLBACK;
  const cmsMembers = [{ name: "Ann", role: "CEO", bio: null, photo: null }];

  it("empty CMS: heading, intro and the explicit groups come from the fallback", () => {
    const r = withLeadershipPreview(EMPTY_ABOUT_PAGE.leadership, "en", preview);
    expect(r.heading).toBe("Leadership");
    expect(r.groups).toHaveLength(2);
    expect(r.members).toEqual([]);
  });

  it("CMS members win: never mixed with, or grouped by, the fallback", () => {
    const r = withLeadershipPreview({ heading: "CMS", intro: null, members: cmsMembers }, "en", preview);
    expect(r.members).toEqual(cmsMembers);
    expect(r.groups).toBeUndefined();
    expect(r.heading).toBe("CMS");
  });

  it("outside an authorised Preview the result is exactly the CMS content", () => {
    const none = previewLeadership("en", false);
    expect(withLeadershipPreview(EMPTY_ABOUT_PAGE.leadership, "en", none)).toEqual({ heading: null, intro: null, members: [] });
  });
});
