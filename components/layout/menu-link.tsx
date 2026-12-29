import type { ComponentProps, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import type { MenuTarget } from "@/lib/menu-model";

type LinkExtras = Pick<
  ComponentProps<"a">,
  "onClick" | "onFocus" | "onBlur" | "onPointerEnter" | "aria-current"
>;

/**
 * Renders a CMS menu item by what it is: an i18n `Link` for frontend routes, a
 * plain anchor for external or same-page destinations, and a non-navigating
 * `span` (same classes, so it looks identical) for placeholders. Callers pass
 * the same `className` for all three, so the approved styling is unchanged.
 */
export function MenuLink({
  target,
  className,
  children,
  ...extras
}: { target: MenuTarget; className: string; children: ReactNode } & LinkExtras) {
  switch (target.kind) {
    case "internal":
      return (
        <Link href={target.href} className={className} {...extras}>
          {children}
        </Link>
      );
    case "external":
      return (
        <a
          href={target.href}
          className={className}
          {...(target.newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          {...extras}
        >
          {children}
        </a>
      );
    case "anchor":
      return (
        <a href={target.href} className={className} {...extras}>
          {children}
        </a>
      );
    default:
      // Same look, but no hover/focus affordance: it is not interactive.
      return (
        <span className={className.split(/\s+/).filter((c) => !/^(hover|focus-visible|group-hover):/.test(c)).join(" ")}>
          {children}
        </span>
      );
  }
}
