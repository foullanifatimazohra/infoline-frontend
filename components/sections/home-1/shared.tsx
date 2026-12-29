import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";

/**
 * Small building blocks shared by every home-1 section, matching the Figma
 * "Home-1" frame: the dot + label eyebrow chip, the centred section header
 * and the rounded (8px) sentence-case buttons.
 *
 * Everything here uses logical properties (ps/pe, start/end) and flips the
 * arrow with `rtl:` so it reads correctly in Arabic without extra props.
 */

type EyebrowTone = "light" | "dark";

const eyebrowTones: Record<EyebrowTone, string> = {
  // Canonical light chip (Figma: #fff fill, 1px #eee border, text darkened to brandblue-600 for contrast).
  light: "border border-[#eee] bg-white text-brandblue-600",
  // Frosted chip on dark sections (Figma: #fff @ 20%, text #74c0e7).
  dark: "bg-white/20 text-brandblue-300 backdrop-blur-md",
};

export function Eyebrow({
  children,
  tone = "light",
  className = "",
}: {
  children: ReactNode;
  tone?: EyebrowTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-[15px] font-medium sm:h-12 sm:text-[18px] ${eyebrowTones[tone]} ${className}`}
    >
      <span aria-hidden className="size-2.5 rounded-full bg-brandblue-500" />
      {children}
    </span>
  );
}

/**
 * Section title: Figma Home AFTER (636:22565) style `heading/2xl/semibold`,
 * Avenir Heavy 36/44, tracking normal (e.g. 636:22826, 636:22924). Below sm it
 * uses the same 28/36 step as the other Home section titles (Clients, Partners).
 * The earlier 64px / 72px sizes came from the superseded Final-design frames.
 * `sectionTitleXl` is kept as an alias so its call sites stay unchanged.
 */
export const sectionTitle =
  "text-[28px] leading-9 font-extrabold tracking-normal sm:text-[36px] sm:leading-11";
export const sectionTitleXl = sectionTitle;

type ButtonVariant = "primary" | "soft" | "outline" | "ghostDark";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-brandblue-500 text-black shadow-[0_8px_24px_-12px_rgba(11,180,255,.9)] hover:bg-brandblue-400 hover:shadow-[0_16px_34px_-14px_rgba(11,180,255,1)]",
  soft: "bg-brandblue-50 text-brandblue-600 hover:bg-white",
  outline:
    "border border-[#cfd8dc] bg-white text-slate-800 hover:border-brandblue-300 hover:text-brandblue-600",
  ghostDark:
    "border border-white/20 text-white hover:border-white/50 hover:bg-white/5",
};

export function PillButton({
  href,
  children,
  variant = "primary",
  size = "md",
  className = "",
  arrow = true,
  iconClassName = "size-4.5",
}: {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: "md" | "lg";
  className?: string;
  arrow?: boolean;
  iconClassName?: string;
}) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[background,box-shadow,border-color,color] duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandblue-400 ${
        size === "lg" ? "h-14 px-5 text-[16px]" : "h-12 px-4 text-[15px] sm:text-[16px]"
      } ${buttonVariants[variant]} ${className}`}
    >
      {children}
      {arrow && (
        <ArrowRight
          aria-hidden
          className={`${iconClassName} transition-transform duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1`}
        />
      )}
    </Link>
  );
}
