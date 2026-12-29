import { useTranslations } from "next-intl";
import Image from "next/image";
import BiographyDialog from "@/components/sections/about/biography-dialog";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import type { AboutLeadership, AboutLeadershipGroup, AboutMember } from "@/lib/about-page";

/** The design's 157×172 card; on phones it shrinks with a narrow column and keeps its proportions. */
const FRAME = "relative aspect-[157/172] w-[157px] max-w-full sm:max-w-[none]";
/** The 1px #ABD7ED ring (146px) and the blue disc (133px), at Figma's offsets. min() keeps the
 * exact pixels at full size (percentages alone round to a different 1/64px) and scales below it. */
const RING =
  "absolute left-[min(5.5px,3.51%)] top-[min(16.27px,9.47%)] aspect-square w-[min(146px,93%)] rounded-full border border-[#ABD7ED]";
const DISC =
  "absolute left-[min(12px,7.65%)] top-[min(22.55px,13.12%)] aspect-square w-[min(133px,84.72%)] rounded-full bg-brandblue-500";

/**
 * One portrait inside the design's frame. A CMS photo is a plain image, so the disc
 * and ring are drawn here and the photo is cropped to the disc. A verified
 * transparent cut-out (`member.cutout`) instead rises above the disc and follows
 * its lower curve, like the approved artwork. A member without a (usable) photo
 * keeps the disc and ring.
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
        className="h-auto w-[157px] max-w-full sm:max-w-[none]"
      />
    );
  }
  const alt = member.photo?.alt || member.name;
  return (
    <div aria-hidden={member.photo ? undefined : true} className={FRAME}>
      <span className={RING} />
      {member.photo && member.cutout ? (
        <>
          <span className={DISC} />
          {/* Straight sides above the disc's centre line, the disc's curve below it. */}
          <span className="absolute left-[7.64331%] top-0 h-[90.43605%] w-[84.71338%] overflow-hidden rounded-b-[50%_42.7515%]">
            <Image
              src={member.photo.src}
              alt={alt}
              width={157}
              height={172}
              className="absolute left-[-9.02256%] top-0 h-[110.57538%] w-[118.04511%] max-w-[none]"
            />
          </span>
        </>
      ) : (
        <span className={`${DISC} overflow-hidden`}>
          {member.photo && (
            <Image src={member.photo.src} alt={alt} width={133} height={133} className="size-full object-cover" />
          )}
        </span>
      )}
    </div>
  );
}

function PersonCard({ member, className = "" }: { member: AboutMember; className?: string }) {
  const t = useTranslations("AboutPage");
  const bio = member.bio?.length ? member.bio : null;
  return (
    <StaggerItem
      className={`relative flex flex-col items-center text-center ${className} ${
        bio
          ? "rounded-2xl has-[[data-bio-trigger]:focus-visible]:outline-2 has-[[data-bio-trigger]:focus-visible]:outline-offset-4 has-[[data-bio-trigger]:focus-visible]:outline-brandblue-600"
          : ""
      }`}
    >
      <Portrait member={member} />
      <p className="mt-3 text-[14px] leading-5 font-bold text-slate-900">{member.name}</p>
      {member.role && (
        <p className="mt-1.5 max-w-[209px] text-[13px] leading-5 text-brandblue-600">{member.role}</p>
      )}
      {bio && (
        <BiographyDialog
          name={member.name}
          role={member.role}
          bio={bio}
          portrait={<Portrait member={member} />}
          labels={{
            trigger: t("leadership.viewBiography"),
            triggerFor: t("leadership.viewBiographyOf", { name: member.name }),
            close: t("leadership.close"),
            biography: t("leadership.biography"),
          }}
        />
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
        <span className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-white px-2 py-2.5 text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-600">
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
 * and role, plus "View biography" when there is a biography (biography-dialog.tsx).
 *
 * `data.groups` renders the two labelled boxes (what the resolver returns for any
 * people). `data.members` renders one unlabelled box in the given order.
 * Source selection and grouping are `resolveLeadership` (lib/about-page.ts).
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
        {/* Flex, not grid, so an incomplete row is centred; the column widths are the grid's. */}
        {group.members.length > 0 && (
          <div
            data-leadership-row
            className={`mx-auto flex flex-wrap justify-center gap-x-5 gap-y-10 ${
              executive ? "lg:max-w-[896px]" : "lg:max-w-[1125px]"
            } ${group.lead ? "mt-10 lg:mt-20" : ""}`}
          >
            {group.members.map((member, i) => (
              <PersonCard
                key={`${i}-${member.name}`}
                member={member}
                className={`w-[calc((100%-20px)/2)] sm:w-[calc((100%-40px)/3)] ${
                  executive ? "lg:w-[calc((100%-60px)/4)]" : "lg:w-[calc((100%-80px)/5)]"
                }`}
              />
            ))}
          </div>
        )}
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
    <section id="leadership" className="scroll-mt-20 bg-white py-24 text-ink lg:py-32">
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
          <DashedSection className="mt-16 px-4 pb-10 pt-8 sm:px-6 xl:mx-[44px] lg:px-10">
            <Stagger
              as="div"
              className="grid grid-cols-2 gap-x-6 gap-y-10 py-4 sm:grid-cols-3 sm:p-4 lg:grid-cols-5 lg:p-7"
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
