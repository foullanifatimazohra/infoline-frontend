/**
 * Contact "Follow us" glyphs, exported from Figma (Contact AFTER, Frame 16
 * 636:21503). Each keeps its own Figma size inside the 40px circle: LinkedIn
 * 16x16, X 19.57x20, Facebook 10.3854x20. Paths are unchanged; the fill is
 * `currentColor` (Figma #455A64 = slate-700). Scoped to this section: the
 * footer keeps its own icons.
 */
import type { ComponentType, SVGProps } from "react";

type GlyphProps = SVGProps<SVGSVGElement>;

const linkedin = (props: GlyphProps) => (
  <svg width={16} height={16} viewBox="0 0 16 16" fill="none" aria-hidden focusable="false" {...props}>
    <path
      d="M15.996 16V15.9994H16V10.1314C16 7.2608 15.382 5.0494 12.026 5.0494C10.4126 5.0494 9.33 5.9348 8.888 6.774H8.8414V5.3174H5.6594V15.9994H8.9728V10.71C8.9728 9.3174 9.2368 7.9706 10.9614 7.9706C12.6608 7.9706 12.686 9.56 12.686 10.7992V16H15.996ZM0.264 5.318H3.5814V16H0.264V5.318ZM1.9214 0C0.8606 0 0 0.8606 0 1.9214C0 2.9822 0.8606 3.8608 1.9214 3.8608C2.9822 3.8608 3.8428 2.9822 3.8428 1.9214C3.842 0.8606 2.9814 0 1.9214 0Z"
      fill="currentColor"
    />
  </svg>
);

const x = (props: GlyphProps) => (
  <svg width={19.57} height={20} viewBox="0 0 19.57 20" fill="none" aria-hidden focusable="false" {...props}>
    <path
      d="M11.6468 8.46864L18.9321 0H17.2057L10.8799 7.3532L5.82741 0H0L7.6403 11.1193L0 20H1.72649L8.40678 12.2348L13.7425 20H19.5699L11.6464 8.46864H11.6468ZM9.28211 11.2173L8.50799 10.1101L2.34857 1.29967H5.00037L9.97108 8.40994L10.7452 9.51718L17.2066 18.7594H14.5548L9.28211 11.2177V11.2173Z"
      fill="currentColor"
    />
  </svg>
);

const facebook = (props: GlyphProps) => (
  <svg width={10.3854} height={20} viewBox="0 0 10.3854 20" fill="none" aria-hidden focusable="false" {...props}>
    <path
      d="M6.74157 20V10.8777H9.80231L10.2615 7.32156H6.74157V5.05147C6.74157 4.0222 7.02622 3.32076 8.50386 3.32076L10.3854 3.31999V0.13923C10.06 0.0969453 8.94308 0 7.64308 0C4.92848 0 3.07002 1.65697 3.07002 4.69927V7.32156H0V10.8777H3.07002V20H6.74157Z"
      fill="currentColor"
    />
  </svg>
);

export const contactSocialGlyphs: Record<string, ComponentType<GlyphProps>> = { linkedin, x, facebook };
