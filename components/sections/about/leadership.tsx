import { useTranslations } from "next-intl";
import Image from "next/image";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import type { AboutLeadership, AboutLeadershipGroup, AboutMember } from "@/lib/about-page";

/**
 * One CMS portrait inside the design's frame. The approved portraits are SVGs that
 * already carry the blue disc (133px) and the 1px #ABD7ED ring (146px) of the
 * 157×172 Figma card (e.g. I1.svg). A CMS photo is a plain image, so the same disc
 * and ring are drawn here at the same offsets and the photo is cropped to the disc.
 * A member without a (usable) photo keeps the disc and ring.
 */
function Portrait({ member }: { member: AboutMember }) {
  // Figma fallback portraits are exports of the whole portrait group (disc, ring and
  // cut-out at 157x172), so they are drawn as is instead of being re-composed.
  if (member.composed && member.photo) {
    return (
      <Image
        src={member.photo.src}
        alt={member.photo.alt || member.name}
        width={157}
        height={172}
        className="h-[172px] w-[157px]"
      />
    );
  }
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
        <p className="mt-1.5 max-w-[209px] text-[13px] leading-5 text-brandblue-600">{member.role}</p>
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
    <div className={`relative rounded-3xl ${className}`}>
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
 * the eyebrow and group labels are fixed UI labels. Each member shows a portrait, name
 * and role (`bio` is carried in the data but has no interface yet).
 *
 * `data.groups` (explicit group values, or the Preview fallback) renders the two labelled
 * boxes. `data.members` (no usable grouping) renders one unlabelled box in CMS order.
 * Source selection is `resolveLeadership` (lib/about-page.ts).
 *
 * A CMS photo is cropped to the disc; the composed fallback exports keep the cut-out
 * above it. That difference is a design item for the biography phase.
 */
/**
 * Grouped layout of the Figma fallback (Board 636:23321, Executive 636:23413 / 636:23372):
 * Board = one row of five; Executive = the lead (CEO) centred, then a row of four.
 * Columns are 209px with a 20px gap (1125px / 896px rows), as in Figma.
 */
function GroupBox({ group, label, first }: { group: AboutLeadershipGroup; label: string; first: boolean }) {
  const executive = group.key === "executive";
  return (
    <DashedSection
      label={label}
      className={`px-4 pt-12 pb-12 lg:px-10 ${first ? "mt-16" : "mt-[49px]"} ${
        executive ? "xl:mx-[133px] lg:pb-[82px]" : "xl:mx-[44px] lg:pb-12"
      }`}
    >
      <Stagger as="div" stagger={0.09} amount={0.2}>
        {group.lead && (
          <div className="flex justify-center">
            <PersonCard member={group.lead} />
          </div>
        )}
        <div
          className={`mx-auto grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 ${
            executive ? "lg:max-w-[896px] lg:grid-cols-4" : "lg:max-w-[1125px] lg:grid-cols-5"
          } ${group.lead ? "mt-10 lg:mt-20" : ""}`}
        >
          {group.members.map((member, i) => (
            <PersonCard key={`${i}-${member.name}`} member={member} />
          ))}
        </div>
      </Stagger>
    </DashedSection>
  );
}

export default function Leadership({ data }: { data: AboutLeadership }) {
  const t = useTranslations("AboutPage");
  // Names, titles and portraits await HR / Company Secretariat approval: outside an
  // authorised Preview there is no fallback, so with no CMS content the section is omitted.
  const groups = data.groups ?? [];
  if (!data.heading && !data.intro && data.members.length === 0 && groups.length === 0) return null;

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

        {groups.map((group, i) => (
          <GroupBox
            key={group.key}
            group={group}
            first={i === 0}
            label={group.label ?? t(group.key === "board" ? "leadership.boardLabel" : "leadership.executiveLabel")}
          />
        ))}

        {data.members.length > 0 && (
          <DashedSection className="mt-16 px-6 pb-10 pt-8 xl:mx-[44px] lg:px-10">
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
