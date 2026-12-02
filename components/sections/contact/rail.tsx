import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { contactSocialGlyphs } from "./social-glyphs";
import { contactSocials, telHref, type ContactDetails, type SocialItem } from "@/lib/contact-details";
import { Stagger, StaggerItem } from "@/components/ui/motion";

/**
 * Right rail for the form section — three stacked cards from the Figma:
 * "Prefer to read first?" (FAQ), Head Office Address (with the extracted map),
 * and Follow us. All server-rendered.
 */
export default function Rail({
  contact,
  socials,
}: {
  contact: ContactDetails;
  socials: SocialItem[];
}) {
  const t = useTranslations("ContactPage.sidebar");
  const visibleSocials = contactSocials(socials).filter((s) => contactSocialGlyphs[s.platform]);

  return (
    <Stagger
      as="div"
      className="flex flex-col gap-5"
      stagger={0.1}
      delayChildren={0.15}
      amount={0.15}
    >
      {/* FAQ card */}
      <StaggerItem className="rounded-2xl bg-white p-6 border border-[#e0e0e0]">
        <h3 className="text-[16px] leading-6 font-extrabold text-slate-900">{t("faq.title")}</h3>
        <p className="mt-3 text-[14px] leading-5 text-slate-600">
          {t("faq.description")}
        </p>
        <Link
          href="/solutions#catalogue"
          className="group mt-4 inline-flex items-center gap-2 text-[13px] leading-4 font-medium uppercase tracking-[1.5px] text-brandblue-600"
        >
          {t("faq.link")}
          <ArrowRight className="size-3.5 transition-transform duration-300 group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </Link>
      </StaggerItem>

      {/* Head office + map */}
      <StaggerItem className="overflow-hidden rounded-2xl bg-white p-6 border border-[#e0e0e0]">
        <h3 className="text-[16px] leading-6 font-extrabold text-slate-900">
          {t("office.title")}
        </h3>
        <p className="mt-3 text-[14px] leading-5 text-slate-600">
          {t("office.address")}
        </p>
        <div className="relative mt-4 h-[171px] overflow-hidden rounded-lg border border-slate-100">
          <Image
            src="/assets/contact/map.jpg"
            alt={t("office.mapAlt")}
            fill
            sizes="(max-width: 1024px) 100vw, 460px"
            className="object-cover"
          />
        </div>
        <dl className="mt-5 flex flex-col gap-2 text-[14px] leading-5">
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-slate-400">{t("office.tel")}</dt>
            <dd className="font-medium text-slate-700" dir="ltr">
              <a href={telHref(contact.phone)}>{contact.phone}</a>
            </dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 text-slate-400">
              {t("office.emailLabel")}
            </dt>
            <dd className="font-medium text-slate-700" dir="ltr">
              <a href={`mailto:${contact.email}`}>{contact.email}</a>
            </dd>
          </div>
        </dl>
      </StaggerItem>

      {/* Socials: CMS profile URLs only; hidden entirely when the CMS has none */}
      {visibleSocials.length > 0 && (
        <StaggerItem className="rounded-2xl bg-white p-6 border border-[#e0e0e0]">
          <h3 className="text-[16px] leading-6 font-extrabold text-slate-900">
            {t("social.title")}
          </h3>
          <p className="mt-3 text-[14px] leading-5 text-slate-600">
            {t("social.description")}
          </p>
          <ul className="mt-4 flex items-center gap-3">
            {visibleSocials.map((social) => {
              const Icon = contactSocialGlyphs[social.platform];
              if (!Icon) return null;
              return (
                <li key={social.platform}>
                  <a
                    href={social.url}
                    aria-label={social.label}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex size-10 items-center justify-center rounded-full bg-slate-50 text-slate-700 transition-colors duration-300 hover:bg-brandblue-500 hover:text-white"
                  >
                    <Icon />
                  </a>
                </li>
              );
            })}
          </ul>
        </StaggerItem>
      )}
    </Stagger>
  );
}
