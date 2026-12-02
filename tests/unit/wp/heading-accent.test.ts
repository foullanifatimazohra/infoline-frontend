import { describe, expect, it } from "vitest";
import { accentSegments, HEADING_ACCENT_CLASS } from "@/lib/heading-accent";

const WHO = "About Infoline, Journey and Commitment";
const ISO = "ISO 9001:2015 quality management, with COPC-certified personnel embedded across operations";
const accented = (h: string) => accentSegments(h).filter((s) => s.className).map((s) => s.text);

describe("heading accents (Figma 636:23186 / 636:23201)", () => {
  it("Who we are: only 'Infoline,' (comma included) is accented, and the text is unchanged", () => {
    expect(accented(WHO)).toEqual(["Infoline,"]);
    expect(accentSegments(WHO).map((s) => s.text).join(" ")).toBe(WHO);
    expect(accentSegments(WHO).find((s) => s.className)?.className).toBe(HEADING_ACCENT_CLASS);
  });

  it("Quality credentials: 'ISO 9001:2015' and 'COPC-certified' are accented; wording is unchanged", () => {
    expect(accented(ISO)).toEqual(["ISO 9001:2015", "COPC-certified"]);
    expect(accentSegments(ISO).map((s) => s.text).join(" ")).toBe(ISO);
  });

  it.each([
    "About Infoline, Journey and Commitment.", // one character different: a later CMS edit
    "Infoline",
    "ISO 9001:2015 quality management",
    "عن إنفولاين",
    "",
  ])("any other heading is left plain: %s", (h) => {
    expect(accentSegments(h)).toEqual([{ text: h }]);
  });
});
