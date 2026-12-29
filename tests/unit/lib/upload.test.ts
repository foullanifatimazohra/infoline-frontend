import { afterEach, describe, expect, it, vi } from "vitest";
import { submitApplication, submitVendorRegistration } from "@/lib/forms";
import { acceptAttribute, COMPANY_PROFILE_RULE, CV_RULE, uploadProblem } from "@/lib/forms/upload";

const file = (name: string, size = 1) => ({ name, size }) as File;
const MB = 1024 * 1024;

describe("uploadProblem", () => {
  it.each([
    ["cv.pdf", CV_RULE, null],
    ["CV.DOCX", CV_RULE, null],
    ["cv.ppt", CV_RULE, "type"],
    ["profile.ppt", COMPANY_PROFILE_RULE, null],
    ["profile.pdf.exe", COMPANY_PROFILE_RULE, "type"],
    ["pdf", COMPANY_PROFILE_RULE, "type"],
  ] as const)("%s", (name, rule, expected) => expect(uploadProblem(file(name), rule)).toBe(expected));

  it("accepts a file of exactly the limit and rejects one byte more", () => {
    expect(uploadProblem(file("a.pdf", 5 * MB), CV_RULE)).toBeNull();
    expect(uploadProblem(file("a.pdf", 5 * MB + 1), CV_RULE)).toBe("size");
    expect(uploadProblem(file("a.pdf", 10 * MB), COMPANY_PROFILE_RULE)).toBeNull();
    expect(uploadProblem(file("a.pdf", 10 * MB + 1), COMPANY_PROFILE_RULE)).toBe("size");
  });

  it("lists the accepted extensions for the file picker", () => {
    expect(acceptAttribute(COMPANY_PROFILE_RULE)).toBe(".pdf,.doc,.docx,.ppt,.pptx");
  });
});

describe("upload endpoints", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([
    ["apply", submitApplication],
    ["vendor", submitVendorRegistration],
  ] as const)("posts FormData to /%s on the CMS origin and lets the browser set Content-Type", async (path, send) => {
    vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "https://cms.test/graphql");
    const fetchMock = vi.fn(async () => Response.json({ success: false, validationErrors: [] }, { status: 422 }));
    vi.stubGlobal("fetch", fetchMock);
    const body = new FormData();
    await expect(send(body)).resolves.toMatchObject({ success: false, validationErrors: [] });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe(`https://cms.test/wp-json/infoline/v1/${path}`);
    expect(init).toMatchObject({ method: "POST", body });
    expect(init.headers).toBeUndefined();
  });
});
