import { PillButton } from "@/components/sections/home-1/shared";
import { Reveal } from "@/components/ui/motion";
import BandVideoBackdrop from "@/components/ui/band-video-backdrop";
import type { IndustriesCta } from "@/lib/industries";

/**
 * Closing contact band. Heading, description and button come from the
 * Industries hub; the band is omitted without a heading, the button without a
 * label and a valid destination.
 */
export default function Cta({ cta }: { cta: IndustriesCta | null }) {
  if (!cta) return null;

  return (
    <section className="bg-white pb-16">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
        <Reveal
          as="div"
          className="relative overflow-hidden rounded-2xl bg-ink p-10 lg:px-11 lg:py-14"
          amount={0.25}
          duration={1.15}
        >
          <BandVideoBackdrop image="/assets/options/bg.jpg" />

          <div className="relative z-10 flex flex-col justify-between gap-6 md:items-center lg:flex-row">
            <div className="flex max-w-[874px] flex-col gap-4">
              <h3 className="text-[28px] leading-9 font-extrabold text-white lg:text-[36px] lg:leading-11">
                {cta.heading}
              </h3>
              {cta.description ? (
                <p className="text-[16px] leading-6 text-slate-100">{cta.description}</p>
              ) : null}
            </div>
            {cta.button ? (
              <PillButton href={cta.button.href} variant="outline">
                {cta.button.label}
              </PillButton>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
