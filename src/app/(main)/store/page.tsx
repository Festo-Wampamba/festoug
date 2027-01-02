import { CoverImage } from "@/components/marketing/cover-image";
import Link from "next/link";
import { ArrowRightIcon, ArrowTopRightIcon } from "@radix-ui/react-icons";
import { getActiveProducts } from "@/lib/content";
import { resolveMediaUrl } from "@/lib/media-url";
import { stripHtml } from "@/lib/sanitize";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Templates & Starter Kits",
  description: "Production-tested Next.js templates, self-hosted VPS blueprints, and starter kits by Festo Wampamba.",
};

export default async function StorePage() {
  const items = await getActiveProducts();

  return (
    <div className="space-y-10">
      <header className="mb-12 border-b border-border pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Storefront</p>
        <h1 className="font-editorial mt-2 text-4xl text-foreground sm:text-6xl">
          Templates &amp; <em className="italic">starter</em> kits.
        </h1>
        <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-muted-foreground">
          Battle-tested website starters and self-hosted VPS infrastructure blueprints extracted from real production systems — zero filler templates.
        </p>
      </header>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center">
          <h2 className="text-lg font-semibold text-foreground">New templates are being packaged</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Need a custom portfolio, SaaS starter, or VPS blueprint right now?
          </p>
          <Link
            href="/get-started"
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-medium text-background"
          >
            Request custom build <ArrowRightIcon className="size-4" aria-hidden />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {items.map((product, index) => {
            const isComingSoon = product.availability === "COMING_SOON";
            return (
              <Link
                key={product.id}
                href={`/store/${product.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/50"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-muted">
                  {product.thumbnailUrl ? (
                    <CoverImage
                      priority={index === 0}
                      sizes="(max-width: 767px) calc(100vw - 76px), (max-width: 1023px) 45vw, 400px"
                      src={resolveMediaUrl(product.thumbnailUrl)}
                      alt={product.name}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-editorial text-4xl text-muted-foreground">
                      {product.name.slice(0, 2)}
                    </div>
                  )}
                  <span
                    className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-medium backdrop-blur-sm ${
                      isComingSoon
                        ? "bg-background/90 text-foreground"
                        : "bg-primary text-primary-foreground"
                    }`}
                  >
                    {isComingSoon ? "Coming soon" : product.category}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h2 className="text-lg font-semibold text-card-foreground group-hover:text-primary transition-colors">
                    {product.name}
                  </h2>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {product.description ? stripHtml(product.description) : "Production starter kit."}
                  </p>
                  <div className="mt-auto flex items-center justify-between border-t border-border pt-4">
                    <span className="font-mono text-base font-semibold text-foreground">
                      {isComingSoon ? `Est. $${product.price}` : `$${product.price}`}
                    </span>
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">
                      {isComingSoon ? "Early access" : "View template"}
                      <ArrowTopRightIcon className="size-4" aria-hidden />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
