import Image from "next/image";
import { useTranslations } from "next-intl";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { Eyebrow, PillButton, sectionTitleXl } from "./shared";

type Pillar = {
  id: string;
  title: string;
  description: string;
  cta: string;
  href: string;
  image: string;
  imageAlt: string;
};

/**
 * Per-card icon tile: blue / indigo / amber.
 * The tile icon is the Figma layer (636:22932 / 22960 / 22988): a black stroke
 * drawn three times with `mix-blend-mode: overlay` over the tile gradient, which
 * is what turns it blue / indigo / gold. The files are the exported layers.
 */
const tones: Record<string, { tile: string; icon: string }> = {
  clients: { tile: "to-[#c5e7f3]", icon: "/assets/home-1/engage/icon-clients.svg" },
  vendors: { tile: "to-[#c7ccea]", icon: "/assets/home-1/engage/icon-vendors.svg" },
  partners: { tile: "to-[#ffedb5]", icon: "/assets/home-1/engage/icon-partners.svg" },
};

/**
 * Section 7 — "Three ways we take work off your operation".
 * Full-card photos (designer PDF "Website Section Updates", page 4) with the text at
 * the top, clear of the people, and a full-width outlined CTA at the foot.
 */
export default function ThreeWays() {
  const t = useTranslations("HomeV1.threeWays");
  const pillars = t.raw("pillars") as Pillar[];

  return (
    <section className="bg-white py-20 text-[#1a1a1c] sm:py-24 lg:pt-19 lg:pb-20">
      <div className="mx-auto w-full max-w-360 px-6 md:px-12 lg:px-20">
        <Stagger as="div" className="mx-auto flex max-w-[800px] flex-col items-center text-center" stagger={0.12}>
          <StaggerItem distance={24}>
            <Eyebrow>{t("eyebrow")}</Eyebrow>
          </StaggerItem>
          <StaggerItem as="h2" className={`mt-6 ${sectionTitleXl}`}>
            {t("title")}
          </StaggerItem>
          <StaggerItem as="p" className="mt-6 max-w-[574px] text-[15px] leading-6 text-slate-700 sm:text-[16px]">
            {t("description")}
          </StaggerItem>
        </Stagger>

        <Stagger
          as="ul"
          className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:mt-20 lg:grid-cols-3"
          stagger={0.14}
          amount={0.2}
        >
          {pillars.map((p) => {
            const tone = tones[p.id] ?? tones.clients;
            return (
              <StaggerItem as="li" key={p.id} className="h-full">
                <article
                  className={`group relative flex h-full min-h-[492px] flex-col overflow-hidden rounded-2xl border border-[#e6ebee] transition-[transform,box-shadow] duration-500 [transition-timing-function:cubic-bezier(.16,1,.3,1)] hover:-translate-y-1.5 hover:shadow-[0_40px_70px_-40px_rgba(13,22,27,0.35)] max-[359px]:min-h-[528px] min-[1400px]:min-h-[528px]`}
                >
                  {/* The 3:4 photo covers the card and does not flip in Arabic. Below 370px of card
                      width the card height sets its scale, hence the 370px floor in `sizes`. The wide
                      single-column cards (540px to md) shift it up so the CTA stays below the faces. */}
                  <div className="pointer-events-none absolute inset-0">
                    <Image
                      src={p.image}
                      alt={p.imageAlt}
                      fill
                      sizes="(min-width: 1024px) 416px, (min-width: 768px) 50vw, (min-width: 370px) 100vw, 370px"
                      className="object-cover object-top min-[540px]:max-md:object-[50%_35%] transition-transform duration-700 [transition-timing-function:cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
                    />
                    {/* Arabic text sits on the dark side of the photo: a soft light keeps it above 4.5:1. */}
                    <div className="absolute inset-0 hidden bg-[radial-gradient(110%_45%_at_100%_20%,rgba(255,255,255,0.24)_45%,transparent)] rtl:block" />
                  </div>

                  <div className="relative flex flex-1 flex-col p-6 sm:p-8 lg:max-xl:p-6">
                    <span
                      className={`relative isolate size-10 overflow-clip rounded-full border-[1.7px] border-[#f7f7f7] bg-gradient-to-b from-[#f7f7f8] ${tone.tile} shadow-[1.7px_3.3px_3.3px_rgba(0,0,0,0.06),1.7px_6.7px_3.3px_rgba(0,0,0,0.04)]`}
                    >
                      {[0, 1, 2].map((layer) => (
                        <Image
                          key={layer}
                          src={tone.icon}
                          alt=""
                          width={26}
                          height={26}
                          aria-hidden
                          className="absolute top-1/2 left-1/2 size-[26px] -translate-x-1/2 -translate-y-1/2 mix-blend-overlay"
                        />
                      ))}
                    </span>
                    <h3 className="mt-5 text-[28px] leading-10 font-extrabold sm:text-[32px]">
                      {p.title}
                    </h3>
                    <p className="mt-1 text-[14px] leading-5">
                      {p.description}
                    </p>
                  </div>

                  <div className="relative p-4 sm:p-5">
                    <PillButton href={p.href} variant="outline" className="w-full bg-white/90 backdrop-blur">
                      {p.cta}
                    </PillButton>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
