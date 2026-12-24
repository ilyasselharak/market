import { cutoutUrl, isLocalImage } from "@/lib/images";
import { cn } from "@/lib/utils";

/**
 * A product photo without its white margins, aligned on the bottom of its box so the appliance
 * stands on whatever edge is there. Shipped photos are real cut-outs and keep their true colours;
 * photos uploaded in Admin are blended so their white background disappears.
 */
export function StandingPhoto({ imageKey, alt = "", className, priority, width = 560 }: { imageKey: string; alt?: string; className?: string; priority?: boolean; width?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized files, no responsive set needed
    <img
      src={cutoutUrl(imageKey, width)}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      className={cn("size-full object-contain object-bottom", !isLocalImage(imageKey) && "mix-blend-multiply", className)}
    />
  );
}
