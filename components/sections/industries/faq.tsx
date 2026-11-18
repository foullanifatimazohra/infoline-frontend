"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Minus, Plus } from "lucide-react";
import { Eyebrow } from "@/components/sections/home-1/shared";
import { MaskText, Stagger, StaggerItem } from "@/components/ui/motion";
import { EASE } from "@/components/ui/motion/shared";
import type { FaqSection } from "@/lib/hub-content";

/**
 * FAQ accordion for the Industries page. One item open at a time (first open by
 * default); the panel animates `height: auto` with a rotating plus. Reduced
 * motion → instant open/close.
 */
export default function Faq({ faq }: { faq: FaqSection | null }) {
  const t = useTranslations("IndustriesPage");
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(0);
  // No CMS questions: the whole section is omitted (never static copy).
  if (!faq) return null;
  const items = faq.items;

  return (
    <section className="bg-slate-25 pt-14 pb-24">
      <div className="mx-auto w-full max-w-360 px-6 lg:px-10 xl:px-20">
        <Stagger
          as="div"
          className="mb-6 flex flex-col gap-lg"
          stagger={0.15}
        >
          <StaggerItem>
            <Eyebrow className="mb-6">{t("faq.eyebrow")}</Eyebrow>
            {faq.heading ? (
              <MaskText
                as="h2"
                className="text-[32px] leading-[1.1] font-black text-slate-900 lg:text-[36px] lg:leading-11"
                segments={[{ text: faq.heading }]}
                amount={0.5}
                duration={0.8}
              />
            ) : null}
          </StaggerItem>
        </Stagger>

        <Stagger as="div" className="mx-auto" stagger={0.08}>
          {items.map((item, i) => {
            const isOpen = i === open;
            return (
              <StaggerItem
                as="div"
                key={`${i}-${item.question}`}
                className="relative border-b border-[#cfd8dc]"
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                  className={`flex w-full items-center py-[18px] pe-14 text-start ${isOpen ? "pb-2" : ""}`}
                >
                  {/* Figma 406:3212: 20/24, Avenir Heavy (600 → Heavy face). */}
                  <span className="text-[20px] leading-6 font-semibold text-slate-900">
                    {item.question}
                  </span>
                </button>
                <span
                  aria-hidden
                  className="pointer-events-none absolute end-0 top-[30px] flex size-9 -translate-y-1/2 items-center justify-center text-brandblue-500"
                >
                  {isOpen ? (
                    <Minus className="size-6" strokeWidth={1.5} />
                  ) : (
                    <Plus className="size-6" strokeWidth={1.5} />
                  )}
                </span>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={
                        reduce ? { duration: 0 } : { duration: 0.4, ease: EASE }
                      }
                      className="overflow-hidden"
                    >
                      <p className="pe-14 pb-4 text-[14px] leading-6 text-slate-600">
                        {item.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </StaggerItem>
            );
          })}
        </Stagger>
      </div>
    </section>
  );
}
