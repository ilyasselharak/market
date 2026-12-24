"use client";

import Image, { type ImageLoader, type ImageProps } from "next/image";
import { ImageIcon } from "lucide-react";
import { cutoutUrl, imageUrl, isLocalImage, isRemoteUrl } from "@/lib/images";
import { cn } from "@/lib/utils";

const loader: ImageLoader = ({ src, width, quality }) => imageUrl(src, width, quality ?? 80);

const cutoutLoader: ImageLoader = ({ src, width }) => cutoutUrl(src, width);

type Props = Omit<ImageProps, "src" | "loader" | "alt"> & { imageKey?: string | null; alt?: string | null;
  /** Without its white background, to sit on a coloured tile. */
  cutout?: boolean;
};

/** Product, category or brand image: a photo shipped with the site, or a Cloudinary public_id (see lib/images). */
export function StoreImage({ imageKey, alt, className, cutout, ...props }: Props) {
  if (!imageKey) {
    return (
      <div className={cn("flex size-full items-center justify-center bg-muted text-muted-foreground/50", className)}>
        <ImageIcon className="size-1/4 max-h-12 max-w-12" aria-hidden />
      </div>
    );
  }
  // Demo photos (full URLs) are shown as they are: no resizing service in front of them.
  if (isRemoteUrl(imageKey)) return <Image unoptimized src={imageKey} alt={alt ?? ""} className={cn("mix-blend-multiply", className)} {...props} />;
  return <Image loader={cutout ? cutoutLoader : loader} src={imageKey} alt={alt ?? ""} className={cn(cutout && !isLocalImage(imageKey) && "mix-blend-multiply", className)} {...props} />;
}
