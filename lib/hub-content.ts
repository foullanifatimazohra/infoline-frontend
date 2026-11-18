import { cleanText } from "@/lib/case-studies";
import type { HubFaq } from "@/lib/wp/types";

/**
 * A hub FAQ ready to render. The section exists only when the CMS supplies at
 * least one complete question/answer pair: rows missing either half are dropped
 * by the loader, and a heading without questions is not a section. Nothing is
 * invented or taken from static copy.
 */
export type FaqSection = {
  heading: string | null;
  items: { question: string; answer: string }[];
};

export function toFaqSection(faq: HubFaq | null | undefined): FaqSection | null {
  if (!faq) return null;
  const items = faq.items.flatMap((i) => {
    const question = cleanText(i.question);
    const answer = cleanText(i.answer);
    return question && answer ? [{ question, answer }] : [];
  });
  return items.length ? { heading: cleanText(faq.heading), items } : null;
}
