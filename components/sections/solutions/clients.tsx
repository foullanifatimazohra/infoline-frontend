import { getLocale, getTranslations } from "next-intl/server";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import { Eyebrow } from "@/components/sections/home-1/shared";
import LogoMarquee from "@/components/ui/logo-marquee";
import { getClientLogosResolved } from "@/lib/clients-fallback";

/**
 * Clients strip. Centered masked heading over a hairline divider, then an
 * animated marquee of CMS client logos.
 */
export default async function Clients() {
  const [t, locale] = await Promise.all([getTranslations("SolutionsPage"), getLocale()]);
  const { logos } = await getClientLogosResolved(locale === "ar" ? "ar" : "en");
  // CMS logos first; with none (empty, failed or untranslated) the approved static list (lib/clients-fallback.ts).
  if (!logos.length) return null;

  return (
    <section className="bg-white py-25">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <div className="">
          <Stagger
            as="div"
            className="mb-4xl flex flex-col items-start gap-sm pb-6 border-b border-slate-100"
            stagger={0.14}
          >
            <StaggerItem className="flex flex-col items-start">
              <Eyebrow className="mb-4">
                {t("clients.eyebrow")}
              </Eyebrow>
              <MaskText
                as="h2"
                className="text-start text-[32px] leading-[1.1] font-black text-slate-900 lg:text-[36px] lg:leading-11"
                segments={[{ text: t("clients.title") }]}
                amount={0.5}
                duration={0.8}
              />
            </StaggerItem>
          </Stagger>

          <LogoMarquee
            logos={logos}
            durationSeconds={30}
            gap="4rem"
            imageHeight={48}
            imageWidth={140}
            className="mt-10"
          />
        </div>
      </div>
    </section>
  );
}
