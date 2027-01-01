import Image from "next/image";

export function FestoAvatar({ isTalking = false, className = "size-7 sm:size-8", sizes = "32px" }: { isTalking?: boolean; className?: string; sizes?: string }) {
  return (
    <span className={`assistant-avatar shrink-0 ${className}`} data-talking={isTalking}>
      <Image src="/images/festo03.png" alt="Festo AI" width={64} height={64} sizes={sizes} className="size-full rounded-full object-cover" />
    </span>
  );
}
