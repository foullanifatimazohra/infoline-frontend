import Image from "next/image";
import { getLocale } from "next-intl/server";
import { Reveal, MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import { Eyebrow } from "@/components/sections/home-1/shared";
import type { ClientLogo, PartnerRows } from "@/lib/clients";
import { getPartnerLogosResolved } from "@/lib/clients-fallback";

type Partner = { name: string; src: string };

function LogoPill({ name, src, hidden }: Partner & { hidden?: boolean }) {
  return (
    <li
      className="mx-1 flex h-11 w-[100px] shrink-0 items-center justify-center rounded-full border border-white/40 bg-white/90 px-4 sm:mx-2 sm:h-15 sm:w-[165px] sm:px-[22px]"
      aria-hidden={hidden || undefined}
    >
      <Image
        src={src}
        alt={hidden ? "" : name}
        width={86}
        height={44}
        loading="lazy"
        decoding="async"
        className="h-8 w-[68px] object-contain opacity-[0.72] sm:h-11 sm:w-[86px]"
      />
    </li>
  );
}

/**
 * Each cycle slides the track by exactly one logo group, so the row stays
 * covered while the visible width is at most (copies - 1) x group width. Pills
 * are a fixed 181px (165px + 16px margin). A group is repeated until it covers
 * COVERED_WIDTH (4344px: 2560px screens and 3440px ultrawides). That gives the
 * approved 4 copies for 8 and 9 logo rows, and more copies for shorter rows, so
 * the loop never shows a gap whatever the CMS count. Only the first copy is
 * exposed to assistive technology.
 */
const PILL_PITCH = 181;
const COVERED_WIDTH = 4344;
export const MIN_MARQUEE_COPIES = 2;

export function marqueeCopies(count: number): number {
  if (count < 1) return 0;
  return Math.max(MIN_MARQUEE_COPIES, Math.ceil(COVERED_WIDTH / (count * PILL_PITCH)) + 1);
}

/** 5s per logo up to the approved 40s cycle, so speed stays constant for short rows. */
export function marqueeDuration(count: number): number {
  return Math.min(40, Math.max(10, count * 5));
}

function MarqueeRow({
  partners,
  direction,
}: {
  partners: Partner[];
  direction: "left" | "right";
}) {
  const copies = marqueeCopies(partners.length);
  return (
    <div className="partners-marquee" dir="ltr">
      <ul
        className={`partners-track partners-track--${direction}`}
        data-copies={copies}
        style={{
          animationDuration: `${marqueeDuration(partners.length)}s`,
          ["--partners-copies" as string]: copies,
        }}
      >
        {Array.from({ length: copies }, (_, copy) =>
          partners.map((p, i) => <LogoPill key={`${copy}-${i}`} {...p} hidden={copy > 0} />),
        )}
      </ul>
    </div>
  );
}

const toPartner = (l: ClientLogo): Partner => ({ name: l.alt, src: l.src });

type PartnersCopy = { eyebrow: string | null; title: string | null; description: string | null };

/**
 * Section 8 — "Clients buy our service. Partners build the platform
 * underneath it." Dark band with two opposing logo rows (Figma
 * `section#partners`). Rows pause on hover; under reduced motion they stop and wrap so every logo stays visible.
 *
 * Heading copy is CMS-managed (Home Settings `partnersSection`); an unfilled
 * field is omitted. The logo rows come from Clients classified `partner`
 * (`clientDetails.clientType`), split by `clientDetails.row` and ordered by
 * `menuOrder`. With no CMS partner placed in a row, the approved static rows
 * are shown instead (lib/clients-fallback.ts); the two are never merged.
 */
export default async function Partners({ copy }: { copy: PartnersCopy }) {
  const locale = (await getLocale()) === "ar" ? "ar" : "en";
  const { status, rows } = await getPartnerLogosResolved(locale);
  return <PartnersView copy={copy} rows={rows} status={status} />;
}

/** Presentational half of `Partners` (also what the component tests render). */
export function PartnersView({
  copy,
  rows,
  status,
}: {
  copy: PartnersCopy;
  rows: PartnerRows;
  status: "ok" | "empty" | "error";
}) {
  const rowOne = rows.rowOne.map(toPartner);
  const rowTwo = rows.rowTwo.map(toPartner);

  return (
    <section
      className="relative overflow-hidden bg-ink py-16 text-white lg:py-[90px]"
      data-partners-status={status}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute top-0 left-1/2 h-[300px] w-[635px] -translate-x-1/2 bg-[radial-gradient(ellipse,rgba(0,188,212,0.13)_0%,rgba(0,188,212,0)_70%)] blur-[13px]"
      />
      {(copy.eyebrow || copy.title || copy.description) && (
        <Stagger
          as="div"
          className="relative mx-auto flex w-full max-w-[1127px] flex-col items-center px-6 text-center"
          stagger={0.12}
          amount={0.4}
        >
          {copy.eyebrow && (
            <StaggerItem distance={24}>
              <Eyebrow tone="dark">{copy.eyebrow}</Eyebrow>
            </StaggerItem>
          )}
          {copy.title && (
            <MaskText
              as="h2"
              className="mt-5 max-w-[867px] text-[28px] leading-9 font-black text-white sm:text-[36px] sm:leading-11"
              segments={[{ text: copy.title }]}
              amount={0.5}
              duration={0.8}
            />
          )}
          {copy.description && (
            <StaggerItem
              as="p"
              className="mt-6 max-w-[929px] text-[16px] leading-6 text-slate-300"
            >
              {copy.description}
            </StaggerItem>
          )}
        </Stagger>
      )}

      {(rowOne.length > 0 || rowTwo.length > 0) && (
        <Reveal
          className="relative mt-10 flex flex-col gap-9 lg:mt-[48px]"
          distance={48}
          blur={false}
          amount={0.2}
        >
          {rowOne.length > 0 && <MarqueeRow partners={rowOne} direction="left" />}
          {rowTwo.length > 0 && <MarqueeRow partners={rowTwo} direction="right" />}
        </Reveal>
      )}

      <style>{`
        .partners-marquee {
          overflow: hidden;
          width: 100%;
          -webkit-mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
          mask-image: linear-gradient(90deg, transparent, #000 5%, #000 95%, transparent);
        }
        .partners-track { display: flex; width: max-content; margin: 0; padding: 0; list-style: none; }
        .partners-track--left { animation: partners-left 40s linear infinite; }
        .partners-track--right { animation: partners-right 40s linear infinite; }
        .partners-marquee:hover .partners-track { animation-play-state: paused; }
        @keyframes partners-left { from { transform: translateX(0); } to { transform: translateX(calc(-100% / var(--partners-copies))); } }
        @keyframes partners-right { from { transform: translateX(calc(-100% / var(--partners-copies))); } to { transform: translateX(0); } }
        /* Reduced motion: the strip stops, and a stopped single-line strip would clip every
           logo past the viewport edge. Wrap the one real set over as many lines as needed
           (centred, unmasked) and drop the aria-hidden repeats. Normal motion is untouched. */
        @media (prefers-reduced-motion: reduce) {
          .partners-track--left, .partners-track--right { animation: none; }
          .partners-marquee { -webkit-mask-image: none; mask-image: none; }
          .partners-track { width: 100%; flex-wrap: wrap; justify-content: center; row-gap: 12px; padding-inline: 16px; box-sizing: border-box; }
          .partners-track > li[aria-hidden="true"] { display: none; }
        }
      `}</style>
    </section>
  );
}
