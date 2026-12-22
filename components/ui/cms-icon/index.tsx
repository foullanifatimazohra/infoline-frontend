import Image, { getImageProps } from "next/image";
import Icon from "@/components/ui/icon";

type CmsIconProps = {
  /** CMS media URL (already passed through resolveCmsImageSrc). */
  src: string;
  className?: string;
  "aria-hidden"?: boolean;
};

const CROSS_ORIGIN = /^https?:\/\//i;
const SVG = /\.svg(?:[?#]|$)/i;

/**
 * CMS icon that follows `currentColor`, like <Icon>.
 *
 * <Icon> uses the file as a CSS mask, and a mask image is fetched in CORS mode.
 * The CMS upload host sends no Access-Control-Allow-Origin, so a mask pointing at
 * it straight is dropped and the icon vanishes. This resolves the URL through the
 * `next/image` optimizer instead, which is same-origin, only fetches hosts already
 * in `images.remotePatterns` (cmsImageConfig) and keeps the alpha channel the mask
 * needs. SVGs are never optimized by Next; for those the original URL is kept.
 *
 * When the optimizer is disabled (`images.unoptimized`, the GoDaddy fallback in
 * cmsImageConfig) a raster icon comes back as its original cross-origin URL, and
 * a mask would vanish. It is then drawn as a plain image instead: no CORS needed,
 * but it shows the file's own colours rather than `currentColor`. The mode is read
 * from what next/image resolved, not from the environment, so there is one source
 * of truth. Optimized mode and SVG icons are unchanged.
 */
export default function CmsIcon({ src, className = "", ...rest }: CmsIconProps) {
  if (!src) return <Icon src="" className={className} {...rest} />;
  const { props } = getImageProps({ src, alt: "", width: 96, height: 96 });
  if (props.src === src && CROSS_ORIGIN.test(src) && !SVG.test(src)) {
    return (
      <Image
        src={src}
        alt=""
        width={96}
        height={96}
        unoptimized
        className={`inline-block object-contain ${className}`}
        {...rest}
      />
    );
  }
  return <Icon src={props.src} className={className} {...rest} />;
}
