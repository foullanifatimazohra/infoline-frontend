import { describe, expect, it } from "vitest";
import {
  PARTNER_FALLBACK_ROWS,
  clientLogoFallback,
  withClientLogoFallback,
  withPartnerFallback,
} from "@/lib/clients-fallback";

const cmsLogo = { id: "9709", src: "https://cms.example.test/moh.png", alt: "Ministry of Health" };

describe("client logo fallback", () => {
  it("has the ten Figma client logos per language, with localized alt text", () => {
    expect(clientLogoFallback("en")).toHaveLength(10);
    expect(clientLogoFallback("ar")).toHaveLength(10);
    expect(clientLogoFallback("en")[0]).toMatchObject({ src: "/assets/clients/moh.svg", alt: "Ministry of Health" });
    expect(clientLogoFallback("ar")[0].alt).toBe("وزارة الصحة");
  });

  it("CMS logos win and are never merged with the fallback", () => {
    const r = withClientLogoFallback({ status: "ok", logos: [cmsLogo] }, "en");
    expect(r.logos).toEqual([cmsLogo]);
  });

  it.each(["empty", "error"] as const)("%s CMS result: shows the fallback, status unchanged", (status) => {
    const r = withClientLogoFallback({ status, logos: [] }, "ar");
    expect(r.status).toBe(status);
    expect(r.logos).toEqual(clientLogoFallback("ar"));
  });
});

describe("partner fallback", () => {
  it("restores the approved 8 + 9 rows", () => {
    expect(PARTNER_FALLBACK_ROWS.rowOne).toHaveLength(8);
    expect(PARTNER_FALLBACK_ROWS.rowTwo).toHaveLength(9);
  });

  it("CMS rows win as soon as one partner is placed", () => {
    const rows = { rowOne: [cmsLogo], rowTwo: [] };
    expect(withPartnerFallback({ status: "ok", rows }).rows).toBe(rows);
  });

  it.each(["empty", "error"] as const)("%s CMS result: shows the fallback rows", (status) => {
    const r = withPartnerFallback({ status, rows: { rowOne: [], rowTwo: [] } });
    expect(r.status).toBe(status);
    expect(r.rows).toBe(PARTNER_FALLBACK_ROWS);
  });
});
