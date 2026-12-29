import { afterEach, describe, expect, it, vi } from "vitest";

type FormsModule = typeof import("@/lib/forms");

const ENDPOINT = "https://cms.test/graphql";

async function load(guard: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", ENDPOINT);
  vi.stubEnv("NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS", guard);
  const fetchMock = vi.fn(async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      data: { submitInquiry: { success: true, message: "", entryId: 1, emailSent: true, validationErrors: [] } },
    }),
  }));
  vi.stubGlobal("fetch", fetchMock);
  const forms: FormsModule = await import("@/lib/forms");
  const endpoint = await import("@/lib/cms-endpoint");
  return { forms, endpoint, fetchMock };
}

const base = {
  name: "Jane Smith",
  organisation: "Example Org",
  workEmail: "jane@example.com",
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS", () => {
  it.each(["service_inquiry", "project_inquiry", "vendor_registration"] as const)(
    "guard on: %s sends no request",
    async (action) => {
      const { forms, fetchMock } = await load("true");
      await expect(forms.submitInquiry({ ...base, action })).rejects.toThrow(/disabled/);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it("guard on: a job application sends no request", async () => {
    const { forms, fetchMock } = await load("true");
    await expect(forms.submitApplication(new FormData())).rejects.toThrow(/disabled/);
    await expect(forms.submitVendorRegistration(new FormData())).rejects.toThrow(/disabled/);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([undefined, "", "false", "TRUE", "1", "true "])(
    "guard value %j keeps existing behaviour: the mutation is sent",
    async (value) => {
      const { forms, endpoint, fetchMock } = await load(value);
      expect(endpoint.areFormSubmissionsDisabled()).toBe(false);
      expect(endpoint.isFormSubmissionEnabled()).toBe(true);
      await forms.submitInquiry({ ...base, action: "service_inquiry" });
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('only the exact string "true" activates the guard', async () => {
    const { endpoint } = await load("true");
    expect(endpoint.areFormSubmissionsDisabled()).toBe(true);
    expect(endpoint.isFormSubmissionEnabled()).toBe(false);
  });

  it("guard on does not affect CMS reads: endpoint, WP client and image allowlist", async () => {
    const { endpoint } = await load("true");
    expect(endpoint.requireCmsEndpoint()).toBe(ENDPOINT);
    const { getWpEndpoint } = await import("@/lib/wp/client");
    expect(getWpEndpoint()).toBe(ENDPOINT);
    const { cmsImageConfig } = await import("@/lib/cms-images");
    expect(cmsImageConfig({ NEXT_PUBLIC_WPGRAPHQL_ENDPOINT: ENDPOINT }).remotePatterns).toEqual([
      { protocol: "https", hostname: "cms.test" },
    ]);
  });

  it("guard on without an endpoint is still blocked", async () => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_WPGRAPHQL_ENDPOINT", "");
    vi.stubEnv("NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS", "true");
    const endpoint = await import("@/lib/cms-endpoint");
    expect(endpoint.isFormSubmissionEnabled()).toBe(false);
  });
});
