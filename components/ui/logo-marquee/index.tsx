"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useAnimationFrame } from "framer-motion";
import { useMediaQuery } from "@/hooks/use-media-query";

export type LogoItem = {
  src: string;
  alt: string;
  width?: number;
  height?: number;
};

type LogoMarqueeProps = {
  logos: LogoItem[];
  durationSeconds?: number;
  gap?: string;
  imageHeight?: number;
  imageWidth?: number;
  className?: string;
};

export default function LogoMarquee({
  logos,
  durationSeconds = 30,
  gap = "4rem",
  imageHeight = 88,
  imageWidth = 120,
  className = "",
}: LogoMarqueeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);

  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  // Like `useMediaQuery`'s first render, false until mounted, so the server markup
  // (the ticker) always matches hydration; a reduced-motion visitor then gets the
  // wrapped list (reading framer's useReducedMotion during render would mismatch).
  const prefersReducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");

  const x = useMotionValue(0);
  // Width of one (un-duplicated) logo set — the wrap distance.
  const halfWidth = useRef(0);

  // Pause when off-screen so it doesn't run in the background.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Measure half the track (the original set) and keep it fresh on resize.
  useEffect(() => {
    const measure = () => {
      if (trackRef.current)
        halfWidth.current = trackRef.current.scrollWidth / 2;
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [logos]);

  useAnimationFrame((_, delta) => {
    if (!inView || hovered || prefersReducedMotion || !halfWidth.current)
      return;
    // px per ms so one full set scrolls by in `durationSeconds`.
    const pxPerMs = halfWidth.current / (durationSeconds * 1000);
    let next = x.get() - pxPerMs * delta;
    // Wrap seamlessly once a full set has passed.
    if (next <= -halfWidth.current) next += halfWidth.current;
    x.set(next);
  });

  if (!logos.length) return null;

  // Reduced motion: the ticker stops, so a clipped strip would hide every logo
  // past the first few (the CMS can return any number). Show the one real set
  // wrapped over as many rows as needed: nothing is clipped, every logo is
  // reachable, and there is no duplicate set to hide from assistive tech.
  if (prefersReducedMotion) {
    return (
      <div
        ref={containerRef}
        data-logo-marquee="wrapped"
        className={`relative w-full ${className}`}
        dir="ltr"
        style={{ ["--gap" as string]: gap }}
      >
        <ul className="flex w-full flex-wrap items-center justify-center gap-x-(--gap) gap-y-8">
          {logos.map((logo, i) => (
            <li key={`${logo.src}-${i}`} className="flex-none">
              <Image
                src={logo.src}
                alt={logo.alt}
                width={logo.width ?? imageWidth}
                height={logo.height ?? imageHeight}
                loading="lazy"
                decoding="async"
                className="h-22 w-auto object-contain transition"
              />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  // Duplicate once so the wrap is invisible.
  const track = [...logos, ...logos];

  return (
    <div
      ref={containerRef}
      data-logo-marquee="ticker"
      className={`relative w-full overflow-hidden ${className}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      dir="ltr"
      style={{ overflow: "hidden", width: "100%", ["--gap" as string]: gap }}
    >
      <motion.ul
        ref={trackRef}
        style={{ x }}
        className="flex w-max items-center gap-(--gap)"
      >
        {track.map((logo, i) => (
          <li key={`${logo.src}-${i}`} className="flex-none">
            <Image
              src={logo.src}
              alt={logo.alt}
              width={logo.width ?? imageWidth}
              height={logo.height ?? imageHeight}
              loading="lazy"
              decoding="async"
              // Duplicated set is decorative for screen readers.
              aria-hidden={i >= logos.length}
              className="h-22 w-auto object-contain transition"
            />
          </li>
        ))}
      </motion.ul>
    </div>
  );
}
