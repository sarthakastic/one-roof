import { getImageProps, type StaticImageData } from "next/image";

type Props = { desktop: StaticImageData; mobile: StaticImageData; alt: string };

/**
 * The app as it looks on the visitor's own screen size: a phone on phones, a browser window on
 * wider screens. The browser downloads only the picture it shows.
 */
export function Screenshot({ desktop, mobile, alt }: Props) {
  const wide = getImageProps({ src: desktop, alt, sizes: "(min-width: 1152px) 720px, 65vw" }).props;
  const phone = getImageProps({ src: mobile, alt, sizes: "256px" }).props;

  return (
    <div className="mx-auto w-66 max-w-full overflow-hidden rounded-[2rem] border-[6px] border-primary bg-background py-3 md:w-auto md:rounded-xl md:border md:border-border md:py-0 md:shadow-xl md:shadow-foreground/5">
      <div aria-hidden className="hidden gap-1.5 border-b bg-muted px-3 py-2.5 md:flex">
        {[1, 2, 3].map((dot) => (
          <span key={dot} className="size-2 rounded-full bg-foreground/20" />
        ))}
      </div>
      <picture>
        {/* The same width as Tailwind's md. */}
        <source media="(min-width: 48rem)" srcSet={wide.srcSet} sizes={wide.sizes} width={wide.width} height={wide.height} />
        <img {...phone} alt={alt} className="h-auto w-full" />
      </picture>
    </div>
  );
}
