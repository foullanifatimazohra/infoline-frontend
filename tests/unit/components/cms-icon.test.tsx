// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CmsIcon from "@/components/ui/cms-icon";

// Lets a test simulate `images.unoptimized` (the GoDaddy build-time fallback):
// next/image then hands the original URL back instead of an optimizer URL.
const imageMode = vi.hoisted(() => ({ unoptimized: false }));
vi.mock("next/image", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/image")>();
  return {
    ...actual,
    getImageProps: (props: Parameters<typeof actual.getImageProps>[0]) =>
      imageMode.unoptimized ? { props: { ...props, src: props.src as string } } : actual.getImageProps(props),
  };
});

afterEach(() => {
  cleanup();
  imageMode.unoptimized = false;
});

const maskOf = (container: HTMLElement) => (container.firstElementChild as HTMLElement).style.maskImage;
const CMS_PNG = "https://cms.infoline.om/wp-content/uploads/2026/09/customer-service-02.png";

describe("CmsIcon", () => {
  it("masks through the same-origin image optimizer, never the CMS host directly (no CORS header there)", () => {
    const cms = CMS_PNG;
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

  describe("with the optimizer disabled (NEXT_IMAGE_UNOPTIMIZED=1)", () => {
    it("draws a cross-origin raster icon as a plain decorative image, not a CORS-blocked mask", () => {
      imageMode.unoptimized = true;
      const { container } = render(<CmsIcon src={CMS_PNG} className="size-6 text-brandblue-500" aria-hidden />);
      const img = container.querySelector("img");
      expect(img).not.toBeNull();
      expect(img?.getAttribute("src")).toBe(CMS_PNG);
      expect(img?.getAttribute("alt")).toBe("");
      expect(img?.getAttribute("aria-hidden")).toBe("true");
      expect(img?.className).toContain("size-6");
      expect(img?.className).toContain("inline-block");
      expect(container.querySelector("[role=img]")).toBeNull();
    });

    it("keeps the mask for SVG and same-origin icons", () => {
      imageMode.unoptimized = true;
      const svg = render(<CmsIcon src="https://cms.infoline.om/wp-content/uploads/icon.svg" aria-hidden />);
      expect(svg.container.querySelector("img")).toBeNull();
      expect(maskOf(svg.container)).toContain("icon.svg");
      cleanup();
      const local = render(<CmsIcon src="/assets/icons/local.png" aria-hidden />);
      expect(local.container.querySelector("img")).toBeNull();
      expect(maskOf(local.container)).toContain("/assets/icons/local.png");
    });
  });
});
