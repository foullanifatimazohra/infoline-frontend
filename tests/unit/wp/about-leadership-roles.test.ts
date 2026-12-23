import { describe, expect, it } from "vitest";
import { LEADERSHIP_FALLBACK, previewLeadership } from "@/lib/about-leadership-fallback";
import { EMPTY_ABOUT_PAGE, resolveLeadership, toAboutPage, type AboutLeadership } from "@/lib/about-page";
import type { RawAboutLanguage, WpLocale } from "@/lib/wp/api";

// Fictional people only.
type Row = { name: string; role?: string | null; group?: string[] | null; bio?: string };

/** A CMS answer through the real mapper and resolver. */
function resolve(rows: Row[], locale: WpLocale = "en") {
  const { content, issues } = toAboutPage({ leadership: { members: rows } } as RawAboutLanguage);
  const leadership = resolveLeadership(
    { status: "ok", content: { ...EMPTY_ABOUT_PAGE, leadership: content.leadership } },
    locale,
    null,
    previewLeadership(locale, false),
  );
  return { leadership, issues: issues.filter((i) => !i.field.endsWith(".photo")) };
}
const shape = (l: AboutLeadership) =>
  Object.fromEntries(
    (l.groups ?? []).map((g) => [g.key, { ...(g.lead ? { lead: g.lead.name } : {}), members: g.members.map((m) => m.name) }]),
  );
const where = (role: string | null) => {
  const g = resolve([{ name: "P", role }]).leadership.groups![0];
  return g.key === "board" ? "board" : g.lead ? "ceo" : "executive";
};

describe("leadership role classification", () => {
  it.each([
    "Chairman", "Chairperson", "Chair of the Board", "Board Chairman", "Board Member", "Member of the Board",
    "Board Director", "Vice Chairman", "Vice Chairperson", "Vice-Chairman", "  BOARD   member. ",
  ])("board: %s", (role) => expect(where(role)).toBe("board"));

  it.each(["CEO", "C.E.O.", "ceo", " Chief   Executive  Officer ", "Chief-Executive Officer", "(CEO)"])("ceo: %s", (role) =>
    expect(where(role)).toBe("ceo"),
  );

  it.each([
    "Chief Strategist, CEO Office", "Deputy CEO", "Assistant CEO", "CEO Office", "Finance Director", "Operations Director",
    "VP Commercial", "VP, Business Development", "Strategy & Transformation Director", "Chief Financial Officer",
    "Chairman & CEO", "Board Secretary", "Something New", "", null,
  ])("executive: %s", (role) => expect(where(role)).toBe("executive"));

  it.each([
    "رئيس مجلس الإدارة", "رئيس مجلس الادارة", "عضو مجلس الإدارة", "عضو مجلس الادارة", "نائب رئيس مجلس الإدارة",
    "نائب رئيس مجلس الادارة", "عضوة مجلس الأدارة", "  رَئِيسُ   مَجْلِسِ الإِدَارَةِ ", "عضـــو مجلس الإدارة",
  ])("Arabic board: %s", (role) => expect(where(role)).toBe("board"));

  it.each(["الرئيس التنفيذي", "رئيس تنفيذي", "الرَّئِيس  التَّنْفِيذِي"])("Arabic CEO: %s", (role) => expect(where(role)).toBe("ceo"));

  it.each(["رئيس", "مدير", "مجلس", "المدير المالي", "نائب الرئيس التنفيذي", "الاستراتيجي الرئيسي، مكتب الرئيس التنفيذي", "أمين سر مجلس الإدارة"])(
    "Arabic executive: %s",
    (role) => expect(where(role)).toBe("executive"),
  );

  it("never rewrites the displayed role", () => {
    const role = "  رَئِيسُ   مَجْلِسِ الإِدَارَةِ ";
    expect(resolve([{ name: "P", role }]).leadership.groups![0].members[0].role).toBe(role.trim());
  });
});

describe("role-based grouping of a CMS response", () => {
  const demo = LEADERSHIP_FALLBACK.groups!;
  const demoRoles = [...demo[0].members, demo[1].lead!, ...demo[1].members].map((m) => m.role);
  const ten: Row[] = demoRoles.map((role, i) => ({ name: `Member ${i}`, role, bio: `<p>Bio ${i}</p>` }));
  const expected = {
    board: { members: ["Member 0", "Member 1", "Member 2", "Member 3", "Member 4"] },
    executive: { lead: "Member 5", members: ["Member 6", "Member 7", "Member 8", "Member 9"] },
  };

  it("gives ten members in the Demo's roles the Demo's structure, biographies kept", () => {
    const { leadership, issues } = resolve(ten);
    expect(shape(leadership)).toEqual(expected);
    expect(issues).toEqual([]);
    const all = leadership.groups!.flatMap((g) => [...(g.lead ? [g.lead] : []), ...g.members]);
    expect(all.map((m) => m.bio)).toEqual(ten.map((_, i) => [{ type: "paragraph", text: `Bio ${i}` }]));
  });

  it("puts the chair first and keeps everyone else in source order", () => {
    const { leadership } = resolve([ten[9], ten[1], ten[6], ten[0], ten[5], ten[2]]);
    expect(shape(leadership)).toEqual({
      board: { members: ["Member 0", "Member 1", "Member 2"] },
      executive: { lead: "Member 5", members: ["Member 9", "Member 6"] },
    });
  });

  it("falls back to the role for an invalid group", () => {
    const { leadership } = resolve([{ name: "A", role: "Board Member", group: ["other"] }]);
    expect(shape(leadership)).toEqual({ board: { members: ["A"] } });
  });

  it("keeps every CEO: the first leads, others join the executives in order and are reported", () => {
    const { leadership, issues } = resolve([
      { name: "A", role: "Finance Director" },
      { name: "B", role: "CEO" },
      { name: "C", role: "Operations Director" },
      { name: "D", role: "Chief Executive Officer" },
    ]);
    expect(shape(leadership)).toEqual({ executive: { lead: "B", members: ["A", "C", "D"] } });
    expect(issues).toEqual([{ field: "leadership.members[3].group", kind: "duplicate-ceo" }]);
  });

  it.each([
    ["en", "Chief Executive Officer", "Managing Director"],
    ["ar", "الرئيس التنفيذي", "المدير العام"],
  ] as const)("an explicit CEO leads over an earlier role-inferred one (%s)", (locale, ceoRole, otherRole) => {
    const { leadership, issues } = resolve(
      [
        { name: "Inferred", role: ceoRole },
        { name: "Exec", role: otherRole, group: ["executive"] },
        { name: "Explicit", role: otherRole, group: ["ceo"] },
      ],
      locale,
    );
    expect(shape(leadership)).toEqual({ executive: { lead: "Explicit", members: ["Inferred", "Exec"] } });
    expect(issues).toEqual([
      { field: "leadership.members[0].group", kind: "missing" },
      { field: "leadership.members[0].group", kind: "duplicate-ceo" },
    ]);
  });

  it.each([
    ["board only", [ten[0], ten[1]], ["board"]],
    ["executives only, no CEO", [ten[6], ten[7]], ["executive"]],
    ["CEO only", [ten[5]], ["executive"]],
    ["no CEO", [ten[0], ten[6]], ["board", "executive"]],
  ])("renders no empty group: %s", (_, rows, keys) => {
    const { leadership } = resolve(rows);
    expect(leadership.groups!.map((g) => g.key)).toEqual(keys);
    expect(leadership.groups!.every((g) => g.lead || g.members.length)).toBe(true);
    expect(leadership.groups!.flatMap((g) => [...(g.lead ? [g.lead] : []), ...g.members])).toHaveLength(rows.length);
  });

  it("groups each language from its own list", () => {
    const en = resolve([{ name: "En", role: "Chairman" }], "en");
    const ar = resolve([{ name: "Ar", role: "الرئيس التنفيذي" }], "ar");
    expect(shape(en.leadership)).toEqual({ board: { members: ["En"] } });
    expect(shape(ar.leadership)).toEqual({ executive: { lead: "Ar", members: [] } });
  });
});
