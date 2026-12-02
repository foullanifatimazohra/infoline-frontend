import { useTranslations } from "next-intl";
import Image from "next/image";
import { Eyebrow } from "@/components/sections/home-1/shared";
import {
  Parallax,
  Stagger,
  StaggerItem,
  MaskText,
} from "@/components/ui/motion";
import type { AboutWhoWeAre } from "@/lib/about-page";
import { accentSegments } from "@/lib/heading-accent";

// Three rounded windows from the Figma export, used as a CSS mask source.
// White = visible, transparent = cut away. Kept as a data URI so it ships with
// the component and never triggers an extra request.
// Figma About AFTER `Union` 636:23188 (519 x 395): the centre window is the
// tall one at the top, the two side windows start 43px lower.
const WHO_BOX_W = 519;
const WHO_BOX_H = 395;
const WHO_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='519' height='395' viewBox='0 0 519 395'%3E%3Crect x='0' y='43' width='167' height='352' rx='20' fill='%23fff'/%3E%3Crect x='176' y='0' width='167' height='352' rx='20' fill='%23fff'/%3E%3Crect x='352' y='43' width='167' height='352' rx='20' fill='%23fff'/%3E%3C/svg%3E\")";

// One photo spans the three windows, cover-fitted to the Union box. The
// fallback photo is the Union itself exported from Figma (2x), so its framing
// is the approved one. Each slice is one window column (167 of 519) holding the
// same box, shifted back by the slice's own left so the picture stays
// continuous across the windows.
const WHO_PHOTO = { x: 0, y: 0, w: WHO_BOX_W, h: WHO_BOX_H };
const WHO_SLICE_W = `${(167 / WHO_BOX_W) * 100}%`;
const WHO_PHOTO_W = `${(WHO_PHOTO.w / 167) * 100}%`;
const WHO_PHOTO_H = `${(WHO_PHOTO.h / WHO_BOX_H) * 100}%`;
const WHO_PHOTO_TOP = `${(WHO_PHOTO.y / WHO_BOX_H) * 100}%`;
const WHO_SLICES = [0, 176, 352].map((x) => ({
  left: `${(x / WHO_BOX_W) * 100}%`,
  shift: `${((WHO_PHOTO.x - x) / 167) * 100}%`,
}));

/**
 * Heading, body and photo come from the CMS (`aboutPage.whoWeAre`); the eyebrow
 * is the section's fixed UI label. The design shows no highlights, so the
 * `highlights` field is not rendered (see the handoff). The heading is one CMS
 * string; the Figma accent ("Infoline,") is applied only to the exact approved
 * heading (lib/heading-accent.ts), so any other CMS heading stays plain.
 */
export default function WhoWeAre({ data }: { data: AboutWhoWeAre }) {
  const t = useTranslations("AboutPage");
  const image = data.image;

  return (
    <section className="relative bg-slate-25 pt-20 lg:pt-[90px]">
      <div className="relative mx-auto grid w-full max-w-360 grid-cols-1 items-start gap-14 px-6 lg:grid-cols-[minmax(0,1fr)_519px] lg:gap-20 lg:px-10">
        {/* Copy */}
        <Stagger as="div" stagger={0.12}>
          <StaggerItem direction="start">
            <Eyebrow>{t("whoWeAre.eyebrow")}</Eyebrow>
          </StaggerItem>
          {data.heading && (
            <MaskText
              as="h2"
              className="mt-5 max-w-[622px] text-[32px] leading-[1.1] font-black lg:text-[36px] lg:leading-11 text-slate-900"
              segments={accentSegments(data.heading)}
              amount={0.5}
              duration={0.85}
            />
          )}

          {data.paragraphs.map((p, i) => (
            <StaggerItem
              as="p"
              key={i}
              direction="start"
              className="mt-6 max-w-[557px] text-[16px] leading-6 text-slate-600"
            >
              {p}
            </StaggerItem>
          ))}
        </Stagger>

        {/* One photo, divided across three rounded windows by a CSS mask. */}
        <Parallax speed={0.08}>
          <div
            className="group relative w-full overflow-hidden"
            style={{
              aspectRatio: `${WHO_BOX_W} / ${WHO_BOX_H}`,
              maskImage: WHO_MASK,
              WebkitMaskImage: WHO_MASK,
              maskRepeat: "no-repeat",
              WebkitMaskRepeat: "no-repeat",
              maskSize: "100% 100%",
              WebkitMaskSize: "100% 100%",
              maskMode: "alpha",
            }}
          >
            {image && WHO_SLICES.map((s) => (
              <div
                key={s.left}
                className="absolute inset-y-0 overflow-hidden"
                style={{ left: s.left, width: WHO_SLICE_W }}
              >
                <div
                  className="absolute"
                  style={{
                    left: s.shift,
                    width: WHO_PHOTO_W,
                    top: WHO_PHOTO_TOP,
                    height: WHO_PHOTO_H,
                  }}
                >
                  <Image
                    src={image.src}
                    alt=""
                    aria-hidden
                    fill
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                  />
                </div>
              </div>
            ))}
          </div>
        </Parallax>
      </div>
    </section>
  );
}
