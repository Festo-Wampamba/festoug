import Link from "next/link";
import {
  ArrowTopRightIcon,
  CodeIcon,
  DesktopIcon,
  LayersIcon,
  StackIcon,
} from "@radix-ui/react-icons";
import { resolveMediaUrl } from "@/lib/media-url";

interface ServiceCardProps {
  title: string;
  icon: string;
  description: string;
  index?: number;
}

type ServiceIcon = typeof CodeIcon;

const ICON_MAP: Record<string, ServiceIcon> = {
  "icon-dev": CodeIcon,
  "icon-dm": DesktopIcon,
  "icon-design": LayersIcon,
  "icon-db": StackIcon,
};

function resolveIcon(icon: string): ServiceIcon | null {
  const key = Object.keys(ICON_MAP).find((k) => icon.includes(k));
  return key ? ICON_MAP[key] : null;
}

export function ServiceCard({ title, icon, description }: ServiceCardProps) {
  const ServiceIcon = resolveIcon(icon);

  return (
    <Link
      href="/services"
      className="group flex h-full flex-col justify-between rounded-2xl border border-border bg-card p-6 transition-colors duration-200 hover:border-primary/50"
    >
      <div>
        <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary transition-colors duration-200 group-hover:bg-primary group-hover:text-primary-foreground">
          {ServiceIcon ? (
            // eslint-disable-next-line react-hooks/static-components
            <ServiceIcon className="size-5" aria-hidden />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={resolveMediaUrl(icon)} alt="" className="size-5 object-contain" aria-hidden />
          )}
        </div>
        <h3 className="text-lg font-semibold tracking-tight text-card-foreground">
          {title}
        </h3>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary">
        Explore service
        <ArrowTopRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
      </span>
    </Link>
  );
}
