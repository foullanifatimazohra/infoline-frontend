import { useTranslations } from "next-intl";
import { Stagger, StaggerItem } from "@/components/ui/motion";
import { socialIcons } from "./social-icons";
import { socialItems, taglineLines, type SiteSettingsData } from "@/lib/contact-details";
import type { FooterColumn, MenuNode, MenuResult } from "@/lib/menu-model";
import { MenuLink } from "../menu-link";

/**
 * Footer presentation requirement (Figma Home AFTER 636:22767, plus Instagram from
 * client review item 20): the "Connect with us" row shows these networks in this
 * order. Selected by the stable CMS `platform` id, never by label. Any other CMS
 * link (YouTube) stays in WordPress and is simply not rendered here.
 */
export const FOOTER_SOCIAL_PLATFORMS = ["x", "linkedin", "facebook", "instagram"] as const;

export function footerSocials<T extends { platform: string }>(socials: T[]): T[] {
  return FOOTER_SOCIAL_PLATFORMS.flatMap((platform) => socials.filter((s) => s.platform === platform).slice(0, 1));
}

export const Footer = ({
  settings,
  columns,
  legal,
}: {
  settings: SiteSettingsData | null;
  /** CMS footer menu: top-level groups with their links. */
  columns: MenuResult<FooterColumn>;
  /** CMS legal menu. */
  legal: MenuResult<MenuNode>;
}) => {
  const t = useTranslations("Footer");
  // Profile URLs come from the CMS only; the locale file just names each network.
  const socials = socialItems(settings, t.raw("socialLabels") as Record<string, string>);
  // Tagline, social heading and legal name come from the CMS in the active language only.
  const tagline = taglineLines(settings?.footerTagline);
  // Only networks with an icon can render; the band exists only if something in it does.
  const visibleSocials = footerSocials(socials).filter((s) => socialIcons[s.platform]);
  const hasTopBand = tagline.length > 0 || visibleSocials.length > 0;

  return (
    <footer id="careers" data-nav-status={columns.status} data-legal-status={legal.status} className="bg-black text-slate-100">
      <div className="mx-auto max-w-360 px-6 md:px-12 xl:px-20">
        {/* Tagline + social links (omitted when neither has content, so no empty padded band) */}
        {hasTopBand && (
        <div className="flex flex-col gap-8 border-t border-white/10 py-12 sm:flex-row sm:items-start sm:justify-between lg:px-[50px]">
          {tagline.length > 0 && (
            <p className="text-lg-plus text-[18px] leading-7 text-slate-100/60">
              {tagline.map((line, i) => (
                <span key={line}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
            </p>
          )}
          {visibleSocials.length > 0 && (
            <div className="flex flex-col gap-3 sm:items-end">
              {settings?.socialHeading && (
                <p className="text-[18px] leading-7 text-slate-100/60">
                  {settings.socialHeading}
                </p>
              )}
              <ul className="flex items-center gap-1 max-sm:-ms-2.5 sm:-me-2.5">
                {visibleSocials.map((social) => {
                  const Icon = socialIcons[social.platform];
                  if (!Icon) return null;
                  // External profiles: plain anchors (the i18n Link is for internal routes).
                  return (
                    <li key={social.platform}>
                      <a
                        href={social.url}
                        aria-label={social.label}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex size-11 items-center justify-center text-slate-100/50 transition-colors duration-300 hover:text-white focus-visible:text-white"
                      >
                        <Icon className="size-6" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
        )}

        {/* Link columns (CMS footer menu; omitted when it has no items) */}
        {columns.items.length > 0 && (
        <Stagger
          as="div"
          className="grid grid-cols-1 gap-10 border-t border-white/10 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-0 lg:[&>*]:px-10"
          stagger={0.08}
          amount={0.25}
        >
          {columns.items.map((column) => (
            <StaggerItem as="div" key={column.id} distance={32} blur={false}>
              <p className="mb-6 text-base font-medium leading-6 text-slate-300">
                {column.title}
              </p>
              <div className="flex flex-col lg:gap-3">
                {column.links.map((link) => (
                  <MenuLink
                    key={link.id}
                    target={link.target}
                    className="text-[13px] leading-5 text-slate-100 max-lg:py-3 transition-colors hover:text-white focus-visible:text-white"
                  >
                    {link.label}
                  </MenuLink>
                ))}
              </div>
            </StaggerItem>
          ))}
        </Stagger>
        )}

        {/* Copyright + legal */}
        <div className="flex flex-col items-start gap-4 border-t border-white/10 py-10 sm:flex-row sm:items-center sm:justify-between xl:ps-10 xl:pe-15">
          <p className="text-xs font-medium uppercase leading-4 tracking-[1.5px] text-slate-600">
            {settings?.legalName ? `${t("copyright")} ${settings.legalName}` : t("copyright")}
          </p>
          <div className="flex flex-wrap gap-x-6">
            {legal.items.map((link) => (
              <MenuLink
                key={link.id}
                target={link.target}
                className="text-base font-medium leading-6 text-slate-400 max-lg:py-2.5 transition-colors hover:text-white focus-visible:text-white"
              >
                {link.label}
              </MenuLink>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
