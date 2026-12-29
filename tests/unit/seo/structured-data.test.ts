import { describe, expect, it } from "vitest";
import { legalDescription } from "@/lib/legal-pages";
import { faqJsonLd, organizationJsonLd, servicesJsonLd } from "@/lib/structured-data";

describe("structured data", () => {
  it("describes the organisation from the given contact details only", () => {
    const org = organizationJsonLd({
      siteUrl: "https://example.test",
      legalName: null,
      email: "a@b.c",
      phone: "+968 1",
      address: "Muscat",
      socialUrls: [],
    });
    expect(org).toMatchObject({ "@type": "Organization", url: "https://example.test", email: "a@b.c", address: "Muscat" });
    expect(org).not.toHaveProperty("legalName");
    expect(org).not.toHaveProperty("sameAs");
  });

  it("lists services in page order with their catalogue anchors", () => {
    const list = servicesJsonLd({
      siteUrl: "https://example.test",
      pageUrl: "https://example.test/en/solutions",
      services: [
        { id: "a", title: "A", summary: "Sum" },
        { id: "b", title: "B", summary: null },
      ],
    }) as { itemListElement: { position: number; item: Record<string, unknown> }[] };
    expect(list.itemListElement.map((i) => [i.position, i.item.name, i.item.url])).toEqual([
      [1, "A", "https://example.test/en/solutions#cat-a"],
      [2, "B", "https://example.test/en/solutions#cat-b"],
    ]);
    expect(list.itemListElement[1].item).not.toHaveProperty("description");
  });

  it("emits nothing without content", () => {
    expect(servicesJsonLd({ siteUrl: "", pageUrl: "", services: [] })).toBeNull();
    expect(faqJsonLd(null)).toBeNull();
    expect(faqJsonLd({ items: [] })).toBeNull();
  });
});

describe("legalDescription", () => {
  it("uses the first paragraph as plain text and cuts at a word", () => {
    expect(legalDescription("<h2>T</h2><p>We <a href='#'>respect</a> privacy.</p><p>More</p>")).toBe("We respect privacy.");
    expect(legalDescription("<p>one two three four</p>", 10)).toBe("one two…");
  });
});
