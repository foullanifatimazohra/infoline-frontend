"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem, Reveal } from "@/components/ui/motion";
import type { VacanciesResult, Vacancy } from "@/lib/careers-vacancies";

/** The CMS stores the type as free text ("Full Time"); the known value gets the localized label. */
const FULL_TIME = /^full[\s-]?time$/i;

/**
 * Vacancies — the hiring table, driven entirely by the WordPress Careers
 * records the page loads (`loadVacancies`). The locale files only carry the
 * section chrome (eyebrow, title, column labels), never vacancy data.
 * Optional CMS fields (discipline, location, job type) are omitted when empty.
 *
 * On desktop it reads as a table with a header row; below `sm` it collapses
 * into stacked cards (role / meta / apply). The grid-template-columns come
 * from CSS variables so RTL flips column order automatically with the
 * document direction.
 */
export default function Vacancies({ result }: { result: VacanciesResult }) {
  const t = useTranslations("CareersPage");
  const col = (k: string) => t(`vacancies.columns.${k}`);
  const locale = useLocale();
  const roles = result.status === "cms" ? result.roles : [];
  /** English shows the CMS label (same on every job); Arabic keeps its localized column label (AR CMS labels are sentences, not a button). */
  const applyLabel = (role: Vacancy) =>
    locale === "en" && role.portalLabel ? role.portalLabel : col("apply");

  return (
    <section
      id="vacancies"
      className="scroll-mt-24 bg-brandblue-900/[0.04] pt-10 pb-4 lg:pt-11"
    >
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        <Stagger
          as="div"
          className="flex flex-col items-start"
          stagger={0.1}
          delayChildren={0.05}
          amount={0.25}
        >
          <StaggerItem className="mb-4" distance={24}>
            <Eyebrow>{t("vacancies.eyebrow")}</Eyebrow>
          </StaggerItem>

          <MaskText
            as="h2"
            className="max-w-[641px] text-[32px] leading-[1.1] font-extrabold lg:text-[36px] lg:leading-11 text-ink"
            segments={[{ text: t("vacancies.title") }]}
            stagger={0.05}
            duration={0.85}
          />

          <StaggerItem
            as="p"
            className="mt-4 max-w-[735px] text-[16px] leading-6 text-slate-600"
          >
            {t("vacancies.note")}
          </StaggerItem>
        </Stagger>

        {result.status !== "cms" ? (
          <p
            role="status"
            data-vacancies-state={result.status}
            className="mt-10 border-t border-b border-[#e0e0e0] py-8 text-[16px] leading-6 text-slate-600"
          >
            {t(
              result.status === "empty"
                ? "vacancies.empty"
                : "vacancies.unavailable",
            )}
          </p>
        ) : (
          <>
            {/* Table header — desktop only */}
            <div
              aria-hidden
              className="mt-10 hidden gap-6 border-b border-[#e0e0e0] pb-[17px] sm:grid sm:[grid-template-columns:var(--vac-cols)]"
              style={{ ["--vac-cols" as string]: "659fr 276fr 272fr 71fr" }}
            >
              <span className="text-[14px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-600">
                {col("role")}
              </span>
              <span className="text-[14px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-600">
                {col("discipline")}
              </span>
              <span className="text-[14px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-600">
                {col("location")}
              </span>
              <span className="text-end text-[14px] leading-4 font-medium uppercase tracking-[1.5px] whitespace-nowrap text-slate-600">
                {col("apply")}
              </span>
            </div>

            <ul>
              {roles.map((role) => (
                <li key={role.id} className="group border-b border-[#e0e0e0]">
                  <Reveal
                    as="div"
                    className="py-[18px]"
                    amount={0.3}
                    distance={28}
                    duration={0.8}
                  >
                    <div
                      className="grid gap-4 sm:gap-6 sm:[grid-template-columns:var(--vac-cols)] sm:items-center"
                      style={{
                        ["--vac-cols" as string]: "659fr 276fr 272fr 71fr",
                      }}
                    >
                      {/* Role */}
                      <h3 className="text-[16px] leading-6 font-bold text-ink transition-colors duration-300 group-hover:text-brandblue-600">
                        {role.title}
                      </h3>

                      {/* Discipline */}
                      <div className="text-[16px] leading-6 font-medium text-slate-600">
                        {role.discipline && (
                          <>
                            {/* Mobile label */}
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 sm:hidden">
                              {col("discipline")} ·{" "}
                            </span>
                            {role.discipline}
                          </>
                        )}
                      </div>

                      {/* Location */}
                      <div className="text-[16px] leading-6 text-slate-600">
                        {role.location && (
                          <span className="block font-medium text-slate-600">
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 sm:hidden">
                              {col("location")} ·{" "}
                            </span>
                            {role.location}
                          </span>
                        )}
                        {role.jobType && (
                          <span className="text-[14px] leading-5 text-slate-500">
                            {FULL_TIME.test(role.jobType)
                              ? t("vacancies.fullTime")
                              : role.jobType}
                          </span>
                        )}
                      </div>

                      {/* Apply — external recruitment portal from the CMS (`portalUrl`, http(s) only).
                          No valid URL: unavailable control, never an invented destination.
                          This is plain navigation; it does not touch any form submission path. */}
                      <div className="sm:text-end">
                        {role.portalUrl ? (
                          <a
                            href={role.portalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${applyLabel(role)} — ${role.title}`}
                            className="inline-flex items-center gap-2.5 whitespace-nowrap text-[16px] leading-6 font-medium text-brandblue-500 transition-colors duration-300 hover:text-brandblue-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brandblue-500"
                          >
                            {applyLabel(role)}
                            <ArrowRight className="size-[18px] rtl:rotate-180" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            disabled
                            aria-label={`${col("apply")} — ${role.title}`}
                            className="inline-flex cursor-not-allowed items-center gap-2.5 whitespace-nowrap text-[16px] leading-6 font-medium text-brandblue-500 opacity-60"
                          >
                            {col("apply")}
                            <ArrowRight className="size-[18px] rtl:rotate-180" />
                          </button>
                        )}
                      </div>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
