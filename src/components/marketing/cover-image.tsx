import Image from "next/image";
import { isRemoteMediaUrl } from "@/lib/media-url";

const variants: Record<string, string> = JSON.parse(process.env.NEXT_PUBLIC_PROJECT_VARIANTS || "{}");

export function CoverImage({ src, alt, sizes, className, priority = false }: {
  src: string;
  alt: string;
  sizes: string;
  className: string;
  priority?: boolean;
}) {
  const props = {
    src, alt, className,
    decoding: "async",
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : "auto",
  } as const;
  // External CMS URLs retain their original delivery. Local additions without
  // prebuilt variants use Next's optimizer until the next image build.
  if (variants[src] || isRemoteMediaUrl(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img {...props} alt={alt} sizes={variants[src] ? sizes : undefined} srcSet={variants[src]} />;
  }
  return <Image {...props} alt={alt} width={1440} height={900} sizes={sizes} />;
}
