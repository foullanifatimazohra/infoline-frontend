import { useTranslations } from "next-intl";
import type { CaseStudiesPageData, CaseStudyChapter } from "@/lib/case-studies";
import {
  Stagger,
  StaggerItem,
  CountUp,
  MaskText,
} from "@/components/ui/motion";

/**
 * The case studies. Each chapter pairs a quiet meta rail (number, client,
 * scale, service line) with the story: challenge → approach → results, closed by
 * the client quote where the CMS has one. Fully CMS-driven: every block is
 * omitted when its field is empty (never replaced by invented content), and the
 * "01 — / 02 — / 03 —" headings count only the blocks that are shown.
 */
export default function Chapters({
  status,
  chapters,
}: {
  status: CaseStudiesPageData["status"];
  chapters: CaseStudyChapter[];
}) {
  const t = useTranslations("CaseStudiesPage");
  const label = (k: string) => t(`labels.${k}`);
  const step = (n: number) => String(n).padStart(2, "0");

  if (status !== "cms") {
    return (
      <section className="bg-white pt-20 pb-24">
        <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
          <p
            role="status"
            data-case-studies-state={status}
            className="border-t border-b border-grey-300 py-8 text-[16px] leading-6 text-slate-600"
          >
            {t(status === "empty" ? "states.empty" : "states.unavailable")}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white pt-20 pb-24">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
        <div className="flex flex-col gap-28 lg:gap-44">
          {chapters.map((c) => {
            // Counts the story blocks actually shown, so headings never skip a number.
            let shown = 0;
            return (
              <article
                key={c.number}
                id={`case-${c.number}`}
                className="grid gap-12 lg:grid-cols-[306px_1fr] lg:gap-[74px]"
              >
                {/* Meta rail */}
                <Stagger
                  as="div"
                  className="flex flex-col items-start lg:sticky lg:top-32 lg:self-start"
                  stagger={0.1}
                  delayChildren={0.05}
                  amount={0.25}
                >
                  <StaggerItem
                    as="span"
                    className="text-[72px] font-bold leading-[1.2] text-lightblue-300 [direction:ltr] lg:text-[100px]"
                    blur={false}
                  >
                    {c.number}.
                  </StaggerItem>

                  <StaggerItem className="mt-2">
                    <span className="text-[13px] leading-4 uppercase tracking-[1.5px] font-medium text-brandblue-600">
                      {label("caseStudy")}
                      {c.serviceLine ? ` · ${c.serviceLine}` : ""}
                    </span>
                  </StaggerItem>

                  {c.client ? (
                    <StaggerItem className="mt-5 flex w-full flex-col gap-2 border-t border-grey-300 pt-5">
                      <div className="text-[13px] leading-4 uppercase tracking-[1.5px] font-medium text-slate-500">
                        {label("client")}
                      </div>
                      <p className="max-w-[34ch] text-[13px] leading-5 text-ink">
                        {c.client}
                      </p>
                    </StaggerItem>
                  ) : null}

                  {c.scale ? (
                    <StaggerItem className="mt-5 flex w-full flex-col gap-2 border-t border-grey-300 pt-5">
                      <div className="text-[13px] leading-4 uppercase tracking-[1.5px] font-medium text-slate-500">
                        {label("scale")}
                      </div>
                      <p className="max-w-[34ch] text-[13px] leading-5 text-ink">
                        {c.scale}
                      </p>
                    </StaggerItem>
                  ) : null}

                  {c.serviceLine ? (
                    <StaggerItem className="mt-5 flex w-full flex-col gap-2 border-t border-grey-300 pt-5">
                      <div className="text-[13px] leading-4 uppercase tracking-[1.5px] font-medium text-slate-500">
                        {label("serviceLine")}
                      </div>
                      <p className="max-w-[34ch] text-[13px] leading-5 font-medium text-ink">
                        {c.serviceLine}
                      </p>
                    </StaggerItem>
                  ) : null}
                </Stagger>

                {/* Story column */}
                <div>
                  <MaskText
                    as="h2"
                    className="max-w-[895px] text-[28px] font-black leading-9 text-ink lg:text-[36px] lg:leading-11"
                    segments={[{ text: c.title }]}
                    amount={0.3}
                    stagger={0.05}
                  />

                  {/* Challenge */}
                  {c.challenge ? (
                    <Stagger as="div" className="mt-8" stagger={0.08} amount={0.2}>
                      <StaggerItem
                        as="h3"
                        className="text-[14px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-900"
                        distance={20}
                      >
                        {step(++shown)} — {label("challenge")}
                      </StaggerItem>
                      <StaggerItem
                        as="p"
                        className="mt-4 text-[14px] leading-5 text-slate-900"
                        distance={28}
                      >
                        {c.challenge}
                      </StaggerItem>
                    </Stagger>
                  ) : null}

                  {/* Approach — labelled rows when the CMS has them, else one paragraph per CMS line */}
                  {c.approachRows.length || c.approach.length ? (
                    <Stagger
                      as="div"
                      className={`mt-8 ${shown ? "border-t border-grey-300 pt-8" : ""}`}
                      stagger={0.08}
                      amount={0.2}
                    >
                      <StaggerItem
                        as="h3"
                        className="text-[14px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-900"
                        distance={20}
                      >
                        {step(++shown)} — {label("approach")}
                      </StaggerItem>
                      <StaggerItem
                        as="div"
                        className="mt-4 flex flex-col gap-2 text-[14px] leading-5 text-slate-700"
                        distance={28}
                      >
                        {c.approachRows.length
                          ? c.approachRows.map((row, i) => (
                              <p key={i}>
                                {row.label ? (
                                  <strong className="font-bold text-slate-900">{row.label} </strong>
                                ) : null}
                                {row.text}
                              </p>
                            ))
                          : c.approach.map((line, i) => (
                              <p key={i}>{line}</p>
                            ))}
                      </StaggerItem>
                    </Stagger>
                  ) : null}

                  {/* Results */}
                  {c.results.length ? (
                    <Stagger
                      as="div"
                      className={`mt-8 ${shown ? "border-t border-grey-300 pt-8" : ""}`}
                      stagger={0.08}
                      amount={0.2}
                    >
                      <StaggerItem
                        as="h3"
                        className="text-[14px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-900"
                        distance={20}
                      >
                        {step(++shown)} — {label("results")}
                      </StaggerItem>

                      <Stagger
                        as="ul"
                        className={`mt-4 grid gap-3 rounded-xl bg-[#fafafa] p-4 ${
                          c.results.length >= 4
                            ? "grid-cols-2 lg:grid-cols-4"
                            : "grid-cols-1 sm:grid-cols-3"
                        }`}
                        stagger={0.1}
                        delayChildren={0.1}
                        amount={0.2}
                      >
                        {c.results.map((r, i) => (
                          <StaggerItem
                            as="li"
                            key={`${i}-${r.value}`}
                            distance={28}
                            blur={false}
                          >
                            <div className="flex h-full flex-col px-6 py-3">
                              <div className="flex items-baseline gap-2">
                                <CountUp
                                  value={r.value}
                                  className="w-fit text-[40px] font-extrabold leading-[1.17] text-brandblue-500 rtl:font-bold [direction:ltr] lg:text-[48px] lg:leading-14"
                                />
                                {r.unit ? (
                                  <span className="text-[14px] leading-5 font-bold text-brandblue-500">
                                    {r.unit}
                                  </span>
                                ) : null}
                              </div>
                              <p className="pt-3 text-[14px] leading-5 text-slate-500">
                                {r.text}
                              </p>
                            </div>
                          </StaggerItem>
                        ))}
                      </Stagger>
                    </Stagger>
                  ) : null}

                  {/* Quote */}
                  {c.quote ? (
                    <Stagger
                      as="div"
                      className="mt-8 rounded-e-[99px] border-s-4 border-brandblue-500 bg-[#f6f9fb] px-6 py-4"
                      amount={0.25}
                    >
                      <StaggerItem distance={28}>
                        <figure>
                          <blockquote>
                            <p className="text-[20px] leading-7 font-bold text-brandblue-600 lg:text-[24px]">
                              {c.quote.text}
                            </p>
                          </blockquote>
                          {c.quote.attribution ? (
                            <figcaption className="pt-5 text-[14px] leading-4 font-medium uppercase tracking-[1.5px] text-slate-700">
                              {c.quote.attribution}
                            </figcaption>
                          ) : null}
                        </figure>
                      </StaggerItem>
                    </Stagger>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
