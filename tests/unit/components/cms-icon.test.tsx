// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CmsIcon from "@/components/ui/cms-icon";

afterEach(cleanup);

const maskOf = (container: HTMLElement) => (container.firstElementChild as HTMLElement).style.maskImage;

describe("CmsIcon", () => {
  it("masks through the same-origin image optimizer, never the CMS host directly (no CORS header there)", () => {
    const cms = "https://cms.infoline.om/wp-content/uploads/2026/09/customer-service-02.png";
    const { container } = render(<CmsIcon src={cms} className="size-6" aria-hidden />);
    const mask = maskOf(container);
    expect(mask).toContain("/_next/image?url=");
    expect(mask).toContain(encodeURIComponent(cms));
    expect(mask).not.toContain('url("https://cms.infoline.om');
    expect(container.firstElementChild?.className).toContain("size-6");
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
  });

  it("renders an empty, inert icon when there is no source", () => {
    const { container } = render(<CmsIcon src="" className="size-6" aria-hidden />);
    expect(container.firstElementChild).not.toBeNull();
    expect(maskOf(container)).not.toContain("/_next/image");
  });
});
