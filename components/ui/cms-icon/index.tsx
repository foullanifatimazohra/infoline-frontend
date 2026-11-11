import { getImageProps } from "next/image";
import Icon from "@/components/ui/icon";

type CmsIconProps = {
  /** CMS media URL (already passed through resolveCmsImageSrc). */
  src: string;
  className?: string;
  "aria-hidden"?: boolean;
};

/**
 * CMS icon that follows `currentColor`, like <Icon>.
 *
 * <Icon> uses the file as a CSS mask, and a mask image is fetched in CORS mode.
 * The CMS upload host sends no Access-Control-Allow-Origin, so a mask pointing at
 * it straight is dropped and the icon vanishes. This resolves the URL through the
 * `next/image` optimizer instead, which is same-origin, only fetches hosts already
 * in `images.remotePatterns` (cmsImageConfig) and keeps the alpha channel the mask
 * needs. SVGs are never optimized by Next; for those the original URL is kept.
 */
export default function CmsIcon({ src, ...rest }: CmsIconProps) {
  if (!src) return <Icon src="" {...rest} />;
  const { props } = getImageProps({ src, alt: "", width: 96, height: 96 });
  return <Icon src={props.src} {...rest} />;
}
