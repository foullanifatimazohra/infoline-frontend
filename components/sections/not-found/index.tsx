import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import StatusPage from "@/components/sections/error/status-page";

/** Title and noindex for any page that renders the 404 design. */
export async function notFoundMetadata(): Promise<Metadata> {
  const t = await getTranslations("ErrorPages.404");
  return {
    title: `${t("meta")} — Infoline`,
    robots: { index: false, follow: true },
  };
}

/** The 404 design (Figma › error/404), shared by the catch-all route and the not-found boundary. */
export default function ThemedNotFound() {
  return <StatusPage status="404" />;
}
