import { ArrowRightIcon, CheckCircledIcon } from "@radix-ui/react-icons";

// The service list and maintenance tiers repeat these paths over 50 times.
export function ServiceIconDefinitions() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <g id="service-check"><CheckCircledIcon /></g>
        <g id="service-arrow"><ArrowRightIcon /></g>
      </defs>
    </svg>
  );
}

export function ServiceIcon({ name, className }: { name: "check" | "arrow"; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} width="15" height="15" viewBox="0 0 15 15">
      <use href={`#service-${name}`} />
    </svg>
  );
}
