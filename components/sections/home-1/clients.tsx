import Image from "next/image";
import { getLocale } from "next-intl/server";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { Eyebrow } from "./shared";
import LogoMarquee from "@/components/ui/logo-marquee";
import { getClientLogosResolved } from "@/lib/clients-fallback";
import { getHomeSettingsSafe } from "@/lib/home-settings";

/**
 * The approved Figma row holds 10 logos at ~135px each. Up to that count the
 * original static row is used unchanged. Beyond it the logos stay on ONE row
 * but move as the site's existing logo ticker, so they are neither shrunk to
 * fit nor wrapped onto extra rows (a design decision this code must not make).
 */
export const MAX_STATIC_ROW = 10;

/**
 * Section 2 — "Trusted by Oman's ministries, authorities and national
 * institutions". Centred heading over a static, centred row of client logos
 * (Figma `clients`); one row from lg, wraps below.
 */
export default async function Clients() {
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  const [{ logos, status }, { settings }] = await Promise.all([getClientLogosResolved(locale), getHomeSettingsSafe(locale)]);
  const copy = settings.clients;
  // CMS logos first; with none (empty, failed or untranslated) the approved static list (lib/clients-fallback.ts).
  if (!logos.length) return null;
  // Live CMS logos keep the existing ticker from the Figma count (10) up, so the approved ten
  // still move as before the misclassified partners were excluded. The static fallback list
  // (CMS empty/failed) and short CMS lists keep the original static row.
  const ticker = status === "ok" ? logos.length >= MAX_STATIC_ROW : logos.length > MAX_STATIC_ROW;

  return (
    <section className="bg-white py-12 text-[#1a1a1c] lg:py-[60px]">
      {(copy.eyebrow || copy.title || copy.description) && (
      <div className="mx-auto w-full max-w-360 px-6 md:px-12 lg:px-20">
        <Stagger
          as="div"
          className="mx-auto flex max-w-[762px] flex-col items-center text-center"
          stagger={0.12}
        >
          {copy.eyebrow && (
            <StaggerItem distance={24}>
              <Eyebrow>{copy.eyebrow}</Eyebrow>
            </StaggerItem>
          )}
          {copy.title && (
            <StaggerItem
              as="h2"
              className="mt-[17px] text-[28px] leading-9 font-black text-slate-900 sm:text-[36px] sm:leading-11"
            >
              {copy.title}
            </StaggerItem>
          )}
          {copy.description && (
            <StaggerItem
              as="p"
              className="mt-[17px] text-[16px] leading-6 text-slate-700"
            >
              {copy.description}
            </StaggerItem>
          )}
        </Stagger>
      </div>
      )}

      {ticker ? (
        <div className="mx-auto mt-7 w-full max-w-360" data-clients-layout="ticker">
          <LogoMarquee
            logos={logos}
            durationSeconds={Math.max(30, logos.length * 3)}
            gap="3rem"
            imageHeight={88}
            imageWidth={135}
          />
        </div>
      ) : (
        <Stagger
          as="ul"
          className="mx-auto mt-7 flex w-full max-w-360 flex-wrap items-center justify-center gap-x-5 gap-y-2 px-6 lg:flex-nowrap lg:gap-x-0"
          stagger={0.06}
          amount={0.2}
        >
          {logos.map((logo) => (
            <StaggerItem as="li" key={logo.id} distance={16} className="flex-none lg:min-w-0 lg:flex-1">
              <Image
                src={logo.src}
                alt={logo.alt}
                width={135}
                height={88}
                loading="lazy"
                className="h-16 w-auto object-contain sm:h-22 lg:w-full"
              />
            </StaggerItem>
          ))}
        </Stagger>
      )}
    </section>
  );
}
