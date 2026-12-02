import { useTranslations } from "next-intl";
import Image from "next/image";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Reveal, Stagger, StaggerItem } from "@/components/ui/motion";
import type { AboutCredentials } from "@/lib/about-page";
import { accentSegments } from "@/lib/heading-accent";

/**
 * Heading, description and badge artwork come from the CMS
 * (`aboutPage.credentials`); the eyebrow is the fixed UI label. The design draws
 * each credential as one badge image (title and issuer are part of the artwork),
 * so only `logo` is rendered; title/issuer feed its alt text. The heading is one
 * CMS string; the Figma accents ("ISO 9001:2015", "COPC-certified") are applied
 * only to the exact approved heading (lib/heading-accent.ts).
 */
export default function Credentials({ data }: { data: AboutCredentials }) {
  const t = useTranslations("AboutPage");
  const badges = data.items.flatMap((item) =>
    item.logo ? [{ src: item.logo.src, alt: item.logo.alt || [item.title, item.issuer].filter(Boolean).join(" — ") }] : [],
  );

  return (
    <section className="bg-white py-24 text-ink lg:py-32">
      <div className="mx-auto grid w-full max-w-360 grid-cols-1 items-center gap-14 px-6 lg:grid-cols-[1.15fr_.85fr] lg:gap-20 lg:px-10">
        <div>
          <Reveal direction="start" distance={24} duration={0.7}>
            <Eyebrow>
              {t("credentials.eyebrow")}
            </Eyebrow>
          </Reveal>
          {data.heading && (
            <MaskText
              as="h2"
              className="mt-5 max-w-[708px] text-[32px] leading-[1.1] font-black lg:text-[36px] lg:leading-11 text-slate-900"
              segments={accentSegments(data.heading)}
              amount={0.5}
              duration={0.85}
            />
          )}
          {data.description && (
            <Reveal
              as="p"
              direction="start"
              distance={28}
              delay={0.1}
              className="mt-6 max-w-[637px] text-[16px] leading-6 text-slate-600"
            >
              {data.description}
            </Reveal>
          )}
        </div>

        <Stagger as="div" className="grid grid-cols-2 gap-4" stagger={0.12}>
          {badges.map((badge, i) => (
            <StaggerItem key={`${i}-${badge.src}`}>
              <Image
                src={badge.src}
                alt={badge.alt}
                width={230}
                height={260}
                className="h-full w-auto object-contain"
              />
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
