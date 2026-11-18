import { useTranslations } from "next-intl";
import { Reveal, MaskText } from "@/components/ui/motion";
import { Eyebrow } from "@/components/sections/home-1/shared";
import type { IndustriesDiffer } from "@/lib/industries";

/**
 * "How does CX differ by industry?" Heading and description are the Industries hub
 * `differ` group; the section is omitted when the CMS leaves both empty, and each
 * part alone when it is empty. The eyebrow is a locale label. `differ.items` is still
 * fetched and mapped (lib/industries.ts) but is deliberately NOT rendered: the approved
 * Figma frame has no list slot. It stays hidden until the Designer approves one
 * (docs/backend/industries-cms-handoff.md).
 */
export default function Differ({ differ }: { differ: IndustriesDiffer | null }) {
  const t = useTranslations("IndustriesPage");
  // Items alone are not enough to show the section: without the approved list slot it would be an empty panel.
  if (!differ || (!differ.heading && !differ.description)) return null;

  return (
    <section className="pt-20 pb-12">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
        <div className="rounded-2xl bg-ink p-8 ring-1 ring-white/10 lg:px-10 lg:py-14">
          <div className="grid gap-8 lg:grid-cols-[1fr_629px] lg:gap-16">
            <div>
              <Eyebrow tone="dark" className="mb-4">
                {t("differ.eyebrow")}
              </Eyebrow>
              {differ.heading ? (
                <MaskText
                  as="h2"
                  className="max-w-[16ch] text-[32px] leading-[1.1] font-black text-white lg:text-[36px] lg:leading-11"
                  segments={[{ text: differ.heading }]}
                  amount={0.5}
                  duration={0.8}
                />
              ) : null}
            </div>
            {differ.description ? (
              <Reveal
                as="p"
                direction="up"
                distance={32}
                className="self-center text-[16px] leading-6 text-slate-100"
              >
                {differ.description}
              </Reveal>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
