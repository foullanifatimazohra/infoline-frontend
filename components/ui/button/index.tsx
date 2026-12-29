import { Link } from "@/i18n/navigation";
import { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "icon";
type ButtonSize = "small" | "large" | "md";

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconPosition?: "left" | "right";
  /** Replaces the default icon size (size-3), e.g. "size-5". */
  iconClassName?: string;
  /** Replaces the size default radius, e.g. "rounded-md". */
  radiusClassName?: string;
  className?: string;
  children?: ReactNode;
}

type LinkProps = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
    href: string;
  };

type NativeButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & {
    href?: undefined;
  };

type ButtonProps = LinkProps | NativeButtonProps;

const sizeClasses: Record<
  ButtonSize,
  {
    text: string;
    tracking: string;
    padding: string;
    iconPadding: string;
    gap: string;
    /** Replaces the default "font-semibold uppercase" label styling. */
    label?: string;
  }
> = {
  // Figma handoff button (action/md/medium): 40px, 14px sentence-case, 8px radius.
  md: {
    text: "text-[14px]",
    tracking: "tracking-normal",
    padding: "h-10 px-4",
    iconPadding: "p-2.5",
    gap: "gap-2",
    label: "normal-case font-medium",
  },
  small: {
    text: "text-[12px]",
    tracking: "tracking-[0.1em]",
    padding: "py-[15px] px-[24px]",
    iconPadding: "p-3.5",
    gap: "gap-2.5",
  },
  large: {
    text: "text-[13px]",
    tracking: "tracking-[0.11em]",
    padding: "px-7.5 py-[20px]",
    iconPadding: "p-[20px]",
    gap: "gap-3",
  },
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-brandblue-500 text-black shadow-[0_8px_24px_-12px_rgba(11,180,255,.9)] transition-[background,box-shadow,transform] duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] hover:bg-brandblue-400 hover:shadow-[0_16px_34px_-14px_rgba(11,180,255,1)]",
  secondary:
    "border border-white/18 text-white transition-[border-color,color,background] duration-300 hover:border-white/[.42] hover:bg-white/[.04]",
  icon: "border border-white/18 text-white transition-[border-color,color,background] duration-300 hover:border-white/[.42] hover:bg-white/[.04]",
};

/** Anchor/button with pointer-tracking magnetic hover, ported from `data-magnetic`. */
export default function Button({
  href,
  children,
  className = "",
  variant = "primary",
  size = "small",
  icon: Icon,
  iconPosition = "left",
  iconClassName,
  radiusClassName,
  ...rest
}: ButtonProps) {
  const isIconOnly = variant === "icon";
  const s = sizeClasses[size];

  const baseClasses = [
    "group inline-flex flex-none flex-wrap items-center justify-center whitespace-nowrap",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brandblue-300",
    isIconOnly
      ? "rounded-full"
      : (radiusClassName ?? (size === "md" ? "rounded-lg" : "rounded-md")),
    isIconOnly ? s.iconPadding : `${s.padding} ${s.gap}`,
    s.text,
    s.tracking,
    // Default label is uppercase semibold; sizes may override it wholesale.
    s.label ?? "font-semibold uppercase",
    variantClasses[variant],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const iconSize = isIconOnly
    ? "size-[18px] rtl:rotate-180"
    : `${iconClassName ?? "size-3"} rtl:rotate-180`;

  // Arrow glides toward the reading direction on hover.
  const nudge =
    "motion-reduce:transition-none motion-reduce:transform-none transition-transform duration-300 [transition-timing-function:cubic-bezier(.16,1,.3,1)] will-change-transform";
  const nudgeRight = `${nudge} group-hover:translate-x-1 rtl:group-hover:-translate-x-1`;
  const nudgeLeft = `${nudge} group-hover:-translate-x-0.5 rtl:group-hover:translate-x-0.5`;

  const content = isIconOnly ? (
    Icon && (
      <Icon
        className={`${iconSize} transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none`}
        strokeWidth={2}
      />
    )
  ) : (
    <>
      {Icon && iconPosition === "left" && (
        <Icon className={`${iconSize} ${nudgeLeft}`} strokeWidth={2} />
      )}
      {children}
      {Icon && iconPosition === "right" && (
        <Icon className={`${iconSize} ${nudgeRight}`} strokeWidth={2} />
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={baseClasses}
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      className={baseClasses}
      {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {content}
    </button>
  );
}
