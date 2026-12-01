import { useTranslations } from "next-intl";
import Image from "next/image";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import type { AboutLeadership, AboutMember } from "@/lib/about-page";

/**
 * One CMS portrait inside the design's frame. The approved portraits are SVGs that
 * already carry the blue disc (133px) and the 1px #ABD7ED ring (146px) of the
 * 157×172 Figma card (e.g. I1.svg). A CMS photo is a plain image, so the same disc
 * and ring are drawn here at the same offsets and the photo is cropped to the disc.
 * A member without a (usable) photo keeps the disc and ring.
 */
function Portrait({ member }: { member: AboutMember }) {
  return (
    <div aria-hidden={member.photo ? undefined : true} className="relative h-[172px] w-[157px]">
      <span className="absolute left-[5.5px] top-[16.27px] size-[146px] rounded-full border border-[#ABD7ED]" />
      <span className="absolute left-3 top-[22.55px] size-[133px] overflow-hidden rounded-full bg-brandblue-500">
        {member.photo && (
          <Image
            src={member.photo.src}
            alt={member.photo.alt || member.name}
            width={133}
            height={133}
            className="size-full object-cover"
          />
        )}
      </span>
    </div>
  );
}

function PersonCard({ member }: { member: AboutMember }) {
  return (
    <StaggerItem className="flex flex-col items-center text-center">
      <Portrait member={member} />
      <p className="mt-3 text-[14px] leading-5 font-bold text-slate-900">{member.name}</p>
      {member.role && (
        <p className="mt-1.5 max-w-[24ch] text-[13px] leading-5 text-brandblue-600">{member.role}</p>
      )}
    </StaggerItem>
  );
}

/**
 * Dashed container (a "boxed section"). The outline is Figma 406:3681 / 406:3682: a
 * 1px #ABD7ED stroke, radius 24, dash 12 / gap 12 (measured from the Figma renders).
 * The browser's own `border-dashed` draws 3px marks and cannot be tuned, so the
 * stroke is an SVG rect inset by half a pixel, which keeps the old border-box
 * geometry. The label straddling the top border is optional (see the Leadership note).
 */
function DashedSection({
  label,
  children,
  className = "",
}: {
  label?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative mt-16 rounded-3xl px-6 pb-10 pt-8 lg:px-10 ${className}`}>
      <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
        <rect
          x={0.5}
          y={0.5}
          rx={23.5}
          fill="none"
          stroke="#ABD7ED"
          strokeDasharray="12 12"
          className="h-[calc(100%-1px)] w-[calc(100%-1px)]"
        />
      </svg>
      {label && (
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-white px-2 py-2.5 text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-400">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}

/**
 * Leadership. Heading, intro and members come from the CMS (`aboutPage.leadership`);
 * the eyebrow is the fixed UI label. Each member shows a portrait, name and role
 * (`bio` has no place in the design).
 *
 * The design has two boxes ("Board of Directors": 5; "Executive Leadership": CEO + 3),
 * but the contract is ONE flat `members` list with no group field, and a role string
 * cannot be told apart reliably in two languages. So the members render in a single
 * dashed box in CMS order, without the two group labels, until Backend adds a group
 * (see docs/backend/about-page-handoff.md). The box is omitted while there are no members.
 */
export default function Leadership({ data }: { data: AboutLeadership }) {
  const t = useTranslations("AboutPage");
  // Names, titles and portraits await HR / Company Secretariat approval, so there
  // is no fallback: with no CMS content the section is omitted, not left empty.
  if (!data.heading && !data.intro && data.members.length === 0) return null;

  return (
    <section className="bg-white py-24 text-ink lg:py-32">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <div className="flex items-center flex-col text-center">
          <Eyebrow>{t("leadership.eyebrow")}</Eyebrow>
          {data.heading && (
            <MaskText
              as="h2"
              className="mt-5 text-[32px] leading-[1.1] font-black lg:text-[36px] lg:leading-11 text-slate-900"
              segments={[{ text: data.heading }]}
              amount={0.5}
              duration={0.85}
            />
          )}
          {data.intro && (
            <p className="mt-4 max-w-[551px] text-[16px] leading-6 text-slate-600">{data.intro}</p>
          )}
        </div>

        {data.members.length > 0 && (
          <DashedSection className="xl:mx-[44px]">
            <Stagger
              as="div"
              className="grid grid-cols-2 gap-x-6 gap-y-10 p-4 sm:grid-cols-3 lg:grid-cols-5 lg:p-7"
              stagger={0.09}
              amount={0.2}
            >
              {data.members.map((member, i) => (
                <PersonCard key={`${i}-${member.name}`} member={member} />
              ))}
            </Stagger>
          </DashedSection>
        )}
      </div>
    </section>
  );
}
