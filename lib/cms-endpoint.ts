/**
 * Browser-side CMS endpoint for the form clients (lib/forms, lib/api-client).
 *
 * There is deliberately NO default: a missing NEXT_PUBLIC_WPGRAPHQL_ENDPOINT
 * throws instead of quietly posting to the production CMS. The env read stays a
 * literal `process.env.NEXT_PUBLIC_*` access so Next inlines it into the bundle.
 * Resolved per call, never at import time. Messages carry no secrets.
 */
/**
 * True when a CMS endpoint is configured. Forms use it to stay visible but
 * disabled on a CMS-free Preview. Literal env access so Next inlines it, which
 * keeps server and client renders in agreement.
 */
export function isCmsEndpointConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_WPGRAPHQL_ENDPOINT);
}

/**
 * Preview safety guard: only the exact string "true" disables form submissions.
 * Set it on a Preview that reads the real CMS so nothing can be written there.
 * Any other value (or unset) keeps the existing behaviour. It does not affect
 * CMS reads, and it cannot protect the public CMS API from direct requests.
 */
export function areFormSubmissionsDisabled(): boolean {
  return process.env.NEXT_PUBLIC_DISABLE_FORM_SUBMISSIONS === "true";
}

/** Forms are submittable only with a CMS endpoint and the guard off. */
export function isFormSubmissionEnabled(): boolean {
  return isCmsEndpointConfigured() && !areFormSubmissionsDisabled();
}

export function requireCmsEndpoint(): string {
  const endpoint = process.env.NEXT_PUBLIC_WPGRAPHQL_ENDPOINT;
  if (!endpoint) {
    throw new Error(
      "NEXT_PUBLIC_WPGRAPHQL_ENDPOINT is not set; refusing to fall back to a default CMS.",
    );
  }
  return endpoint;
}
