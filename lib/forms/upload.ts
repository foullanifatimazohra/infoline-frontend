/** Accepted uploads per Forms API v1.4.0. The server re-validates every file. */
export type UploadRule = { extensions: readonly string[]; maxBytes: number };

const MB = 1024 * 1024;
export const CV_RULE: UploadRule = { extensions: ["pdf", "doc", "docx"], maxBytes: 5 * MB };
export const COMPANY_PROFILE_RULE: UploadRule = { extensions: ["pdf", "doc", "docx", "ppt", "pptx"], maxBytes: 10 * MB };

export const acceptAttribute = (rule: UploadRule) => rule.extensions.map((e) => `.${e}`).join(",");

/** Why a chosen file cannot be sent, or null when it can. */
export function uploadProblem(file: File, rule: UploadRule): "type" | "size" | null {
  const dot = file.name.lastIndexOf(".");
  const extension = dot < 0 ? "" : file.name.slice(dot + 1).toLowerCase();
  if (!rule.extensions.includes(extension)) return "type";
  return file.size > rule.maxBytes ? "size" : null;
}
