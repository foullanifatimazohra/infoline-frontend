"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Eyebrow } from "@/components/sections/home-1/shared";
import CmsIcon from "@/components/ui/cms-icon";
import Button from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import { EASE } from "@/components/ui/motion/shared";
import type { SolutionService as Service, SolutionsPageData } from "@/lib/solutions";

export default function Catalogue({
  status,
  services,
  managedNumber,
  managedId,
  heading,
  intro,
}: {
  status: SolutionsPageData["status"];
  services: Service[];
  /** Standalone Managed Branch entry number; null when a CMS record stands for it. */
  managedNumber: string | null;
  /** The CMS record that has the standalone detail page; its panel links there. */
  managedId?: string;
  heading: string | null;
  intro: string | null;
}) {
  const t = useTranslations("SolutionsPage");
  const managed = useTranslations("SolutionsPage.managedBranch");
  const reduce = useReducedMotion();

  const [activeId, setActiveId] = useState(services[0]?.id ?? "");
  // Mobile accordion only: the open row may be closed. Desktop never reads this.
  const [collapsed, setCollapsed] = useState(false);
  const scrollTo = useRef<string | null>(null);

  const selectMobile = (id: string) => {
    if (id === activeId) {
      setCollapsed((c) => !c);
      return;
    }
    scrollTo.current = id;
    setActiveId(id);
    setCollapsed(false);
  };

  // After switching rows the previously open panel collapses above the new row
  // and can push it off-screen; bring the row back under the header. Focus is
  // never moved: the pressed row keeps it.
  useEffect(() => {
    const id = scrollTo.current;
    scrollTo.current = null;
    if (!id) return;
    const row = document.getElementById(`cat-btn-m-${id}`);
    if (!row) return;
    const top = row.getBoundingClientRect().top;
    if (top < 96 || top > window.innerHeight - 96) {
      row.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  }, [activeId, reduce]);

  // Sync from deep-links (#cat-<id>) on mount, on hashchange, and on a click on a
  // router link to this same page (a menu item): the router changes the URL
  // without a hashchange event.
  useEffect(() => {
    const apply = (raw: string) => {
      let hash = raw.replace(/^#/, "");
      try {
        hash = decodeURIComponent(hash);
      } catch {
        /* keep the raw hash */
      }
      if (hash.startsWith("cat-")) {
        const id = hash.slice(4);
        if (services.some((s) => s.id === id)) {
          setActiveId(id);
          setCollapsed(false);
        }
      }
    };
    const fromUrl = () => apply(window.location.hash);
    const fromLink = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href*="#cat-"]') : null;
      if (link && link.pathname === window.location.pathname) apply(link.hash);
    };
    fromUrl();
    window.addEventListener("hashchange", fromUrl);
    document.addEventListener("click", fromLink);
    return () => {
      window.removeEventListener("hashchange", fromUrl);
      document.removeEventListener("click", fromLink);
    };
  }, [services]);

  const active = services.find((s) => s.id === activeId) ?? services[0];

  // Entrance/exit for the swapping middle column. The states must not depend on
  // `reduce` (the server renders reduce=false); reduced motion makes the
  // transition instant instead.
  const detailMotion = {
    initial: { opacity: 0, y: 14, filter: "blur(6px)" },
    animate: { opacity: 1, y: 0, filter: "blur(0px)" },
    exit: { opacity: 0, y: -10, filter: "blur(6px)" },
    transition: reduce ? { duration: 0 } : { duration: 0.5, ease: EASE },
  };

  if (status !== "cms" || !active) {
    return (
      <section id="catalogue" className="bg-white pt-20 pb-12">
        <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
          <p
            role="status"
            data-solutions-state={status}
            className="border-t border-b border-grey-300 py-8 text-[16px] leading-6 text-slate-600"
          >
            {t(status === "empty" ? "states.empty" : "states.unavailable")}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="catalogue" className="bg-white pt-20 pb-12">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10">
        {/* Header */}
        <Stagger
          as="div"
          className="mb-8 flex flex-col justify-between gap-lg lg:flex-row lg:items-end"
          stagger={0.15}
        >
          <StaggerItem direction="start">
            <Eyebrow className="mb-4">
              {t("catalogue.eyebrow")}
            </Eyebrow>
            {heading ? (
              <MaskText
                as="h2"
                className="max-w-[16ch] text-[32px] leading-[1.1] font-black text-slate-900 lg:text-[36px] lg:leading-11"
                segments={[{ text: heading }]}
                amount={0.5}
                duration={0.8}
              />
            ) : null}
          </StaggerItem>
          {intro ? (
            <StaggerItem
              as="p"
              direction="end"
              className="max-w-[557px] text-[16px] leading-6 text-slate-600"
            >
              {intro}
            </StaggerItem>
          ) : null}
        </Stagger>

        {/* Deep-link anchors for the hero index (sit just above the card). */}
        <div aria-hidden className="relative">
          {services.map((s) => (
            <span
              key={s.id}
              id={`cat-${s.id}`}
              className="absolute -top-28 block h-0 w-0"
            />
          ))}
        </div>

        {/* Interactive card */}
        <div className="hidden overflow-hidden rounded-2xl border border-[#cfd8dc] bg-white lg:grid lg:grid-cols-[260px_1fr]">
          {/* LEFT RAIL */}
          <div className="border-b border-[#cfd8dc] lg:border-e lg:border-b-0">
            <div className="flex overflow-x-auto lg:flex-col lg:overflow-visible">
              {services.map((s) => {
                const isActive = s.id === activeId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveId(s.id)}
                    id={`cat-btn-${s.id}`}
                    aria-pressed={isActive}
                    className={`group relative flex shrink-0 flex-col items-start border-s-2 ps-4 pe-4 py-4 text-start transition-colors lg:h-13 lg:w-full lg:shrink lg:border-b lg:border-b-[#cfd8dc] lg:last:border-b-0 ${
                      isActive
                        ? "border-brandblue-500"
                        : "border-transparent hover:bg-slate-50"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="cat-rail-active"
                        className="absolute inset-0 bg-slate-25"
                        transition={
                          reduce
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 420, damping: 38 }
                        }
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2 text-[13px] leading-5 font-medium">
                      <span
                        className={`tabular-nums ${
                          isActive ? "text-brandblue-600" : "text-slate-400"
                        }`}
                      >
                        {s.number}
                      </span>
                      <span className="text-slate-900">{s.title}</span>
                    </span>
                  </button>
                );
              })}
              {/* Standalone Managed Branch page: its own detail route rather than an in-card view.
                  Only while no CMS record stands for it; a published record is a normal service above. */}
              {managedNumber ? (
              <Link
                href="/solutions/managed-branch-retail"
                className="group relative flex shrink-0 flex-col items-start border-s-2 border-transparent p-4 text-start transition-colors hover:bg-slate-50 lg:w-full lg:shrink"
              >
                <span className="relative z-10 flex items-center gap-2 text-[13px] leading-5 font-medium">
                  <span className="tabular-nums text-slate-400">
                    {managedNumber}
                  </span>
                  <span className="text-slate-900">{managed("title")}</span>
                </span>
              </Link>
              ) : null}
            </div>
          </div>

          {/* MIDDLE — detail copy, changes per service */}
          <div className="relative flex min-h-117 flex-col gap-10 overflow-hidden p-6 lg:flex-row lg:justify-between lg:gap-12 lg:py-6 lg:ps-8 lg:pe-6">
            <Image
              src="/assets/solutions/ellipse-17.svg"
              alt=""
              width={339}
              height={339}
              aria-hidden
              className="pointer-events-none absolute -top-37 -end-66 max-w-[339px]"
            />
            <Image
              src="/assets/solutions/ellipse-16.svg"
              alt=""
              width={227}
              height={227}
              aria-hidden
              className="pointer-events-none absolute -top-22 -end-52 max-w-[227px]"
            />
            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                {...detailMotion}
                className="relative max-w-[622px] flex-1 lg:pt-2"
              >
                <DetailBody service={active} titleAs="h2" detailPage={active.id === managedId} />
              </motion.div>
            </AnimatePresence>
            {active.image ? <ServicePhoto image={active.image} /> : null}
          </div>
        </div>

        {/* Mobile accordion (below lg): each panel follows its row in the DOM. */}
        <div className="overflow-hidden rounded-2xl border border-[#cfd8dc] bg-white lg:hidden">
          {services.map((s) => {
            const open = s.id === activeId && !collapsed;
            return (
              <div key={s.id} className="border-b border-[#cfd8dc]">
                <h3 className="m-0">
                  <button
                    type="button"
                    id={`cat-btn-m-${s.id}`}
                    onClick={() => selectMobile(s.id)}
                    aria-expanded={open}
                    aria-controls={`cat-panel-m-${s.id}`}
                    className={`relative flex w-full scroll-mt-24 flex-col items-start border-s-2 p-4 pe-12 text-start transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brandblue-500 ${
                      open ? "border-brandblue-500 bg-slate-25" : "border-transparent hover:bg-slate-50"
                    }`}
                  >
                    <span className="flex items-center gap-2 text-[13px] leading-5 font-medium">
                      <span className={`tabular-nums ${open ? "text-brandblue-600" : "text-slate-400"}`}>
                        {s.number}
                      </span>
                      <span className="text-slate-900">{s.title}</span>
                    </span>
                    <ChevronDown
                      aria-hidden
                      className={`absolute end-4 top-1/2 size-5 -translate-y-1/2 transition-transform duration-300 motion-reduce:transition-none ${
                        open ? "rotate-180 text-brandblue-600" : "text-slate-400"
                      }`}
                    />
                  </button>
                </h3>
                {open && (
                  <motion.div
                    id={`cat-panel-m-${s.id}`}
                    role="region"
                    aria-labelledby={`cat-btn-m-${s.id}`}
                    initial={detailMotion.initial}
                    animate={detailMotion.animate}
                    transition={detailMotion.transition}
                    className="relative flex flex-col gap-10 overflow-hidden border-t border-[#cfd8dc] p-6"
                  >
                    <div className="relative">
                      <DetailBody service={s} titleAs="p" detailPage={s.id === managedId} />
                    </div>
                    {s.image ? <ServicePhoto image={s.image} /> : null}
                  </motion.div>
                )}
              </div>
            );
          })}
          {managedNumber ? (
          <Link
            href="/solutions/managed-branch-retail"
            className="relative flex w-full flex-col items-start border-s-2 border-transparent p-4 pe-12 text-start transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brandblue-500"
          >
            <span className="flex items-center gap-2 text-[13px] leading-5 font-medium">
              <span className="tabular-nums text-slate-400">{managedNumber}</span>
              <span className="text-slate-900">{managed("title")}</span>
            </span>
            <ArrowRight
              aria-hidden
              className="absolute end-4 top-1/2 size-5 -translate-y-1/2 text-slate-400 rtl:rotate-180"
            />
          </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function DetailBody({
  service: s,
  titleAs,
  detailPage,
}: {
  service: Service;
  titleAs: "h2" | "p";
  detailPage: boolean;
}) {
  const managed = useTranslations("SolutionsPage.managedBranch");
  const Title = titleAs;
  return (
    <>
      {/* flex wrapper: the icon is inline-block, whose line box would add ~7px under it */}
      {s.icon ? (
        <div className="flex">
          <CmsIcon src={s.icon} className="size-6 text-brandblue-600" aria-hidden />
        </div>
      ) : null}
      <Title className="mt-4 text-[24px] leading-7 font-extrabold text-slate-900">
        {s.title}
      </Title>
      {s.headline ? <p className="mt-6 text-[16px] leading-6 font-medium text-slate-900">{s.headline}</p> : null}
      {s.summary ? (
        <p className={`${s.headline ? "mt-1.5" : "mt-6"} text-[14px] leading-5 text-slate-500`}>{s.summary}</p>
      ) : null}
      {s.summary || s.headline ? <hr className="mt-6 border-[#cfd8dc]" /> : null}

      {/* Channel / capability tags */}
      {s.tags.length ? (
        <div className="mt-6 flex flex-wrap gap-x-2 gap-y-3">
          {s.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[#cfd8dc] bg-white px-4 py-2.5 text-[12px] leading-4 font-medium text-slate-400"
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      {s.cta || detailPage ? (
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
          {s.cta ? (
            <Button
              href={s.cta.href}
              icon={ArrowRight}
              iconPosition="right"
              size="md"
              variant="primary"
            >
              {s.cta.label}
            </Button>
          ) : null}
          {detailPage ? (
            <Link
              href="/solutions/managed-branch-retail"
              aria-label={`${managed("learnMore")}: ${s.title}`}
              className="inline-flex min-h-10 items-center text-[13px] font-bold text-brandblue-600 underline underline-offset-4 hover:text-brandblue-800 hover:decoration-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandblue-500"
            >
              {managed("learnMore")}
            </Link>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function ServicePhoto({ image }: { image: { src: string; alt: string } }) {
  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-2xl lg:h-[420px] lg:w-[290px] lg:shrink-0 lg:self-start">
      <Image
        src={image.src}
        alt={image.alt}
        height={420}
        width={290}
        className="size-full object-cover"
      />

      {/* Gradient overlay */}
      <div className="absolute inset-0 rounded-2xl bg-[linear-gradient(180deg,rgba(11,180,255,0.22)_0%,rgba(37,165,226,0)_100%)]" />
    </div>
  );
}
