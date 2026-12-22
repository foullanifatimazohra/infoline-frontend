import { describe, expect, it } from "vitest";
import { APPROVED_LEADERSHIP, LEADERSHIP_FALLBACK, previewLeadership } from "@/lib/about-leadership-fallback";
import {
  EMPTY_ABOUT_PAGE,
  resolveLeadership,
  type AboutLeadership,
  type AboutLeadershipRole,
  type AboutMember,
} from "@/lib/about-page";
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

// Fictional people only: no real person's data belongs in test fixtures.
const person = (name: string, group?: AboutLeadershipRole): AboutMember => ({
  name,
  role: "Role",
  bio: null,
  photo: null,
  ...(group ? { group } : {}),
});
const people = (groups: (string | undefined)[], prefix = "Cms") =>
  groups.map((g, i) => person(`${prefix} ${i}`, g as AboutLeadershipRole | undefined));
const approved = (prefix: string): AboutLeadership => ({
  heading: `${prefix} heading`,
  intro: null,
  members: [person(`${prefix} chair`, "board"), person(`${prefix} chief`, "ceo")],
});
const cms = (over: Partial<AboutLeadership> = {}, status: "ok" | "empty" | "error" = "ok") => ({
  status,
  content: { ...EMPTY_ABOUT_PAGE, leadership: { ...EMPTY_ABOUT_PAGE.leadership, ...over } },
});
const NO_PREVIEW = previewLeadership("en", false);
const namesOf = (r: AboutLeadership) =>
  [...r.members, ...(r.groups ?? []).flatMap((g) => [...(g.lead ? [g.lead] : []), ...g.members])].map((m) => m.name);

describe("resolveLeadership (source selection)", () => {
  it("ships no approved fallback yet, in either language", () => {
    expect(APPROVED_LEADERSHIP).toEqual({ en: null, ar: null });
  });

  it("valid CMS members win over every fallback, and lists are never mixed", () => {
    const r = resolveLeadership(cms({ members: people([undefined]) }), "en", approved("En"), LEADERSHIP_FALLBACK);
    expect(namesOf(r)).toEqual(["Cms 0"]);
    expect(r.groups?.map((g) => g.key)).toEqual(["executive"]);
  });

  it.each(["ok", "empty"] as const)("a successful answer (%s) without members uses the approved fallback", (status) => {
    const r = resolveLeadership(cms({}, status), "en", approved("En"), LEADERSHIP_FALLBACK);
    expect(namesOf(r)).toEqual(["En chair", "En chief"]);
    expect(r.heading).toBe("En heading");
    expect(r.groups?.map((g) => g.key)).toEqual(["board", "executive"]);
  });

  it("CMS heading wins while the approved people still fill the empty list", () => {
    const r = resolveLeadership(cms({ heading: "CMS" }), "en", approved("En"), NO_PREVIEW);
    expect(r.heading).toBe("CMS");
    expect(namesOf(r)).toEqual(["En chair", "En chief"]);
  });

  it("each language uses only its own approved fallback", () => {
    expect(namesOf(resolveLeadership(cms(), "ar", approved("Ar"), previewLeadership("ar", true)))).toEqual(["Ar chair", "Ar chief"]);
    // No Arabic approval: nobody, never the English people.
    const r = resolveLeadership(cms(), "ar", null, previewLeadership("ar", true));
    expect(r).toEqual({ heading: null, intro: null, members: [] });
  });

  it("no approved fallback and no Preview: exactly the CMS content", () => {
    const r = resolveLeadership(cms({ heading: "CMS" }), "en", null, NO_PREVIEW);
    expect(r).toEqual({ heading: "CMS", intro: null, members: [] });
  });

  it("hideSection hides everything, whatever fallback exists", () => {
    const r = resolveLeadership(
      cms({ hidden: true, heading: "CMS", members: people([undefined]) }),
      "en",
      approved("En"),
      LEADERSHIP_FALLBACK,
    );
    expect(r).toEqual({ heading: null, intro: null, members: [], hidden: true });
  });

  it("a CMS failure (visibility unknown) never brings the approved people back", () => {
    const r = resolveLeadership(cms({}, "error"), "en", approved("En"), NO_PREVIEW);
    expect(r).toEqual({ heading: null, intro: null, members: [] });
  });

  it("a CMS failure keeps today's Demo behaviour (Preview list, English only)", () => {
    expect(resolveLeadership(cms({}, "error"), "en", null, previewLeadership("en", true)).groups).toHaveLength(2);
    expect(resolveLeadership(cms({}, "error"), "ar", null, previewLeadership("ar", true)).groups).toBeUndefined();
  });
});

describe("resolveLeadership (grouping)", () => {
  const resolve = (members: AboutMember[]) => resolveLeadership(cms({ members }), "en", null, NO_PREVIEW);

  it("builds two boxes; the ceo leads Executive Leadership and is not a third group", () => {
    const r = resolve(people(["executive", "board", "ceo", "board", "executive"]));
    expect(r.members).toEqual([]);
    expect(r.groups?.map((g) => g.key)).toEqual(["board", "executive"]);
    expect(r.groups![0].members.map((m) => m.name)).toEqual(["Cms 1", "Cms 3"]);
    expect(r.groups![1].lead?.name).toBe("Cms 2");
    expect(r.groups![1].members.map((m) => m.name)).toEqual(["Cms 0", "Cms 4"]);
  });

  it("works without a ceo, and keeps a second ceo among the executives", () => {
    expect(resolve(people(["executive"])).groups).toEqual([{ key: "executive", members: people(["executive"]) }]);
    const two = resolve(people(["ceo", "ceo"])).groups![0];
    expect([two.lead?.name, two.members.map((m) => m.name)]).toEqual(["Cms 0", ["Cms 1"]]);
  });

  it("infers a missing group from the role, and lets an explicit group win", () => {
    const r = resolve([
      { ...person("explicit exec"), role: "Chairman", group: "executive" },
      { ...person("inferred board"), role: "Board Member" },
      { ...person("explicit board"), role: "CEO", group: "board" },
      { ...person("inferred ceo"), role: "CEO" },
    ]);
    expect(r.members).toEqual([]);
    expect(r.groups![0].members.map((m) => m.name)).toEqual(["inferred board", "explicit board"]);
    expect([r.groups![1].lead?.name, r.groups![1].members.map((m) => m.name)]).toEqual(["inferred ceo", ["explicit exec"]]);
  });
});
