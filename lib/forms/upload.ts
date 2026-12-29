/**
 * Accepted uploads. Types follow Forms API v1.4.0; the size is the CMS hosting limit
 * per file (4 MB), which is lower than the API's own. The server re-validates every file.
 */
export type UploadRule = { extensions: readonly string[]; maxBytes: number };

const UPLOAD_MAX_BYTES = 4 * 1024 * 1024;
export const CV_RULE: UploadRule = { extensions: ["pdf", "doc", "docx"], maxBytes: UPLOAD_MAX_BYTES };
export const COMPANY_PROFILE_RULE: UploadRule = { extensions: ["pdf", "doc", "docx", "ppt", "pptx"], maxBytes: UPLOAD_MAX_BYTES };

export const acceptAttribute = (rule: UploadRule) => rule.extensions.map((e) => `.${e}`).join(",");

/** Why a chosen file cannot be sent, or null when it can. */
export function uploadProblem(file: File, rule: UploadRule): "type" | "size" | null {
  const dot = file.name.lastIndexOf(".");
  const extension = dot < 0 ? "" : file.name.slice(dot + 1).toLowerCase();
  if (!rule.extensions.includes(extension)) return "type";
  return file.size > rule.maxBytes ? "size" : null;
}
