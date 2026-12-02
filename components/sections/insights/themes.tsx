import Image from "next/image";
import { useTranslations } from "next-intl";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { Stagger, StaggerItem } from "@/components/ui/motion";

// One Figma glyph per theme slot, in locale order (Insights AFTER 636:20346):
// user-group-02 (636:20398), energy (636:20406), artificial-intelligence-04
// (636:20414), rocket-01 (636:20422). Exported SVGs, 28x28, stroke colour baked in.
const themeIcons = [
  "/assets/insights/themes/culture-excellence.svg",
  "/assets/insights/themes/clarity-speed.svg",
  "/assets/insights/themes/ai-digital-acceleration.svg",
  "/assets/insights/themes/value-growth.svg",
];

type Theme = { value: string; title: string; description: string };

/**
 * Content themes — the four pale cards with the counted-up +26 value, theme
 * name and one-line description (the design repeats +26 as a placeholder
 * figure, so the data drives whatever the editors put in).
 */
export default function Themes() {
  const t = useTranslations("InsightsPage");
  const items = t.raw("themes.items") as Theme[];

  return (
    // `isolate` keeps the pattern's negative z-index inside this section.
    <section className="relative isolate pt-6 pb-12">
      {/* Figma BG-pattern (406:4793): faint grid + four crosses, the original
          export. Fixed Figma size at every width, 338px from the left of the
          1440 frame (9.7px left of centre), 18px above the section; behind
          the content, never mirrored in RTL. The page's overflow-x-clip trims
          it on narrow screens. `max-w-[none]`, not `max-w-none`: the latter
          resolves to the project's --spacing-none (0) in Tailwind v4. */}
      <Image
        src="/assets/insights/bg-pattern.svg"
        alt=""
        aria-hidden
        width={744.545}
        height={520}
        className="pointer-events-none absolute -top-[18px] left-[calc(50%-382px)] -z-10 h-[520px] w-[744.545px] max-w-[none] select-none"
      />
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
        <Stagger as="div" stagger={0.12} amount={0.2}>
          <StaggerItem direction="start" className="mb-10 flex flex-col items-center text-center">
            <Eyebrow className="mb-4">
              {t("themes.eyebrow")}
            </Eyebrow>
            <h2 className="text-[28px] leading-9 font-extrabold lg:text-[36px] lg:leading-11 text-slate-900">
              {t("themes.title")}
            </h2>
          </StaggerItem>

          <Stagger
            as="div"
            className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
            stagger={0.1}
          >
            {items.map((theme, i) => {
              const icon = themeIcons[i % themeIcons.length];
              return (
              <StaggerItem
                key={theme.title}
                as="div"
                className="rounded-2xl bg-slate-25 p-6"
              >
                {/* Figma Frame 27 (636:20397): 50px circle, subtle brand fill, 2px white border, soft shadow. */}
                <span className="mb-5 flex size-[50px] items-center justify-center rounded-full border-2 border-white bg-[#ecf4f9] drop-shadow-[0px_8px_6px_rgba(71,75,85,0.08)]">
                  <Image src={icon} alt="" aria-hidden width={28} height={28} className="size-7" />
                </span>
                <h3 className="mb-2 text-[16px] leading-6 font-bold text-slate-900">
                  {theme.title}
                </h3>
                <p className="text-[14px] leading-5 text-slate-600">
                  {theme.description}
                </p>
              </StaggerItem>
              );
            })}
          </Stagger>
        </Stagger>
      </div>
    </section>
  );
}
