import { useTranslations } from "next-intl";
import { Reveal, Stagger, StaggerItem, MaskText } from "@/components/ui/motion";
import { Eyebrow } from "@/components/sections/home-1/shared";
import type { IndustriesDiffer } from "@/lib/industries";

/**
 * "How does CX differ by industry?" Heading, description and the optional list of
 * differences are the Industries hub `differ` group; the section is omitted when the
 * CMS leaves the whole group empty, and each part alone when it is empty. The eyebrow
 * is a locale label. The list has no slot in the approved Figma frame: it renders only
 * when the CMS supplies items (designer review pending, docs/backend/industries-cms-handoff.md).
 */
export default function Differ({ differ }: { differ: IndustriesDiffer | null }) {
  const t = useTranslations("IndustriesPage");
  if (!differ) return null;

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
          {differ.items.length ? (
            <Stagger
              as="ul"
              className="mt-10 grid gap-8 border-t border-white/10 pt-8 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]"
              stagger={0.1}
            >
              {differ.items.map((item, i) => (
                <StaggerItem as="li" key={`${i}-${item.title}`} className="flex flex-col gap-2">
                  <h3 className="text-[16px] leading-6 font-extrabold text-white">{item.title}</h3>
                  <p className="text-[14px] leading-5 text-slate-300">{item.description}</p>
                </StaggerItem>
              ))}
            </Stagger>
          ) : null}
        </div>
      </div>
    </section>
  );
}
