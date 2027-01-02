"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";
import { createContext, useContext, lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  BackpackIcon, ChatBubbleIcon, ChevronDownIcon, Cross2Icon, DashboardIcon, EnterIcon,
  ExitIcon, FileTextIcon, GearIcon, HamburgerMenuIcon, HomeIcon,
  LayersIcon, LockClosedIcon, ReaderIcon,
} from "@radix-ui/react-icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BrandMark } from "@/components/brand/brand-logo";

// Portfolio first: the header carries the work. Blog and Store are secondary,
// reachable from the menu's "More" group and the footer.
const links = [
  { label: "Home", href: "/", Icon: HomeIcon },
  { label: "Work", href: "/portfolio", Icon: LayersIcon },
  { label: "Services", href: "/services", Icon: GearIcon },
  { label: "Resume", href: "/resume", Icon: FileTextIcon },
  { label: "Contact", href: "/contact", Icon: ChatBubbleIcon },
];

const moreLinks = [
  { label: "Blog", href: "/blog", Icon: ReaderIcon },
  { label: "Store", href: "/store", Icon: BackpackIcon },
];

// Keep the server-rendered active pill until the desktop nav is used.
// Once loaded, retain the motion components across route changes.
const MotionEnabled = createContext(false);
const DesktopPills = lazy(() => import("./desktop-navigation"));

// Leave the closing panel mounted only for the duration of its exit transition.
function useMenuPresence(open: boolean) {
  const [retained, setRetained] = useState(false);
  if (open && !retained) setRetained(true);
  useEffect(() => {
    if (!retained || open) return;
    const timer = window.setTimeout(() => setRetained(false), 200);
    return () => window.clearTimeout(timer);
  }, [open, retained]);
  return retained || open;
}

const GLASS_BUTTON = "liquid-glass liquid-press flex items-center justify-center rounded-full text-foreground";

type AvatarUser = { name?: string | null; image?: string | null };
function UserAvatar({ user }: { user: AvatarUser }) {
  return user.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.image} alt="" className="size-7 rounded-full object-cover" />
  ) : <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">{user.name?.charAt(0) || "U"}</span>;
}

function NavPills({ isHovered, isActive }: { isHovered: boolean; isActive: boolean }) {
  const motionEnabled = useContext(MotionEnabled);
  const active = isActive ? <span aria-hidden className="liquid-pill absolute inset-0 rounded-full" /> : null;
  if (!motionEnabled) return active;
  return (
    <Suspense fallback={active}>
      <DesktopPills isHovered={isHovered} isActive={isActive} />
    </Suspense>
  );
}

type MoreMenuProps = {
  pathname: string;
  isHovered: boolean;
  onHover: (key: string | null) => void;
  isActive: (href: string) => boolean;
};

// Owns its open state: outside clicks, Escape and route changes close it.
function MoreMenu({ pathname, isHovered, onHover, isActive }: MoreMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [previousPath, setPreviousPath] = useState(pathname);
  const itemRef = useRef<HTMLLIElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const showMore = useMenuPresence(isOpen);
  const isMoreActive = moreLinks.some(({ href }) => isActive(href));

  if (pathname !== previousPath) {
    setPreviousPath(pathname);
    setIsOpen(false);
  }

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!itemRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <li ref={itemRef} className="relative">
      <NavPills isHovered={isHovered} isActive={isMoreActive} />
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls="more-navigation"
        onClick={() => setIsOpen(open => !open)}
        onMouseEnter={() => onHover("more")}
        onFocus={() => onHover("more")}
        onBlur={() => onHover(null)}
        className={`relative inline-flex min-h-11 items-center gap-1 rounded-full pl-4 pr-3 text-sm font-medium transition-colors duration-200 ${
          isMoreActive ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
        }`}
      >
        More
        <ChevronDownIcon aria-hidden className={`size-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
      </button>
        {showMore && (
          <ul data-menu-open={isOpen} inert={!isOpen} id="more-navigation" className="liquid-menu absolute right-0 top-full mt-2 w-48 rounded-2xl p-2 text-popover-foreground">
            {moreLinks.map(({ label, href, Icon }) => (
              <li key={href}>
                <Link href={href} aria-current={isActive(href) ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-secondary ${isActive(href) ? "font-semibold text-primary" : ""}`}>
                  <Icon aria-hidden />{label}
                </Link>
              </li>
            ))}
          </ul>
        )}
    </li>
  );
}

type MobileLinkProps = (typeof links)[number] & { isActive: boolean; onNavigate: () => void };

function MobileLink({ label, href, Icon, isActive, onNavigate }: MobileLinkProps) {
  return (
    <li>
      <Link href={href} onClick={onNavigate} aria-current={isActive ? "page" : undefined} className={`liquid-press flex min-h-12 items-center gap-3 rounded-full px-4 text-sm font-medium ${isActive ? "liquid-pill text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}><Icon className="size-[18px]" aria-hidden />{label}</Link>
    </li>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const showAccount = useMenuPresence(accountOpen);
  const showMobile = useMenuPresence(menuOpen);
  const [isScrolled, setIsScrolled] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [previousPath, setPreviousPath] = useState(pathname);
  const headerRef = useRef<HTMLElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  if (pathname !== previousPath) {
    setPreviousPath(pathname);
    setMenuOpen(false);
    setAccountOpen(false);
  }

  useEffect(() => {
    if (!accountOpen && !menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!headerRef.current?.contains(target)) setMenuOpen(false);
      if (!accountRef.current?.contains(target)) setAccountOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (accountOpen) { setAccountOpen(false); accountButtonRef.current?.focus(); }
      else { setMenuOpen(false); menuButtonRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [accountOpen, menuOpen]);

  // Past the first few pixels the bar condenses: frosted layer firms up, contents shrink slightly.
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));
  const closeMenu = () => setMenuOpen(false);

  return (
    <header ref={headerRef} className="glass-chrome sticky top-0 z-40" data-scrolled={isScrolled || undefined}>
      <div className="site-header-inner max-[380px]:gap-1 flex min-h-[76px] flex-wrap items-center justify-between gap-4 py-3">
        <Link prefetch={false} href="/" aria-label="FestoUG — Festo Wampamba home" className="group inline-flex max-w-full shrink-0 items-center gap-3 max-[380px]:gap-1.5 text-foreground">
          <BrandMark variant="tile" className="size-9 shrink-0 transition-transform duration-200 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100" />
          <span className="min-w-0">
            <span className="block text-base font-semibold leading-tight tracking-tight text-foreground">FestoUG</span>
            <span className="mt-0.5 block max-[380px]:hidden text-xs font-normal tracking-normal text-muted-foreground">
              Festo Wampamba<span className="hidden sm:inline"> · Software engineer</span>
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden lg:block"
          onPointerEnter={() => setMotionEnabled(true)}
          onFocus={() => setMotionEnabled(true)}
        >
          <MotionEnabled.Provider value={motionEnabled}>
            <ul className="liquid-glass flex items-center gap-0.5 rounded-full p-1" onMouseLeave={() => setHovered(null)}>
              {links.map(({ label, href }) => {
                const active = isActive(href);
                return (
                  <li key={href} className="relative">
                    <NavPills isHovered={hovered === href} isActive={active} />
                    <Link
                      href={href}
                      prefetch={hovered === href && !active ? null : false}
                      aria-current={active ? "page" : undefined}
                      onMouseEnter={() => setHovered(href)}
                      onFocus={() => setHovered(href)}
                      onBlur={() => setHovered(null)}
                      className={`relative inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium transition-colors duration-200 ${
                        active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
              <MoreMenu pathname={pathname} isHovered={hovered === "more"} onHover={setHovered} isActive={isActive} />
            </ul>
          </MotionEnabled.Provider>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          {isPending ? <div aria-hidden className="size-11" /> : session?.user ? (
            <div ref={accountRef} className="relative">
              <button ref={accountButtonRef} type="button" aria-label="Account menu" aria-expanded={accountOpen} aria-controls="account-panel" onClick={() => { setMenuOpen(false); setAccountOpen(open => !open); }} className={`${GLASS_BUTTON} min-h-11 gap-2 px-2 text-sm md:pr-4`}>
                <UserAvatar user={session.user} /><span className="hidden max-w-24 truncate md:inline">{session.user.name?.split(" ")[0] || "Account"}</span>
              </button>
                {showAccount && (
                  <div data-menu-open={accountOpen} inert={!accountOpen} id="account-panel" className="liquid-menu absolute right-0 top-full mt-2 w-60 rounded-2xl p-2 text-popover-foreground">
                    <div className="mb-1 border-b border-border px-3 py-3"><p className="truncate text-sm font-semibold">{session.user.name}</p><p className="truncate text-xs text-muted-foreground">{session.user.email}</p></div>
                    {session.user.role === "ADMIN" ? <Link href="/admin" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-secondary"><LockClosedIcon aria-hidden />Admin panel</Link> : <><Link href="/dashboard" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-secondary"><DashboardIcon aria-hidden />Dashboard</Link><Link href="/dashboard/settings" className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm hover:bg-secondary"><GearIcon aria-hidden />Profile settings</Link></>}
                    <button type="button" onClick={() => { setAccountOpen(false); void signOut(); }} className="mt-1 flex min-h-11 w-full items-center gap-3 rounded-xl border-t border-border px-3 text-left text-sm text-destructive hover:bg-destructive/10"><ExitIcon aria-hidden />Sign out</button>
                  </div>
                )}
            </div>
          ) : <Link prefetch={false} href="/auth/signin" aria-label="Sign in" title="Sign in" className={`${GLASS_BUTTON} size-11`}><EnterIcon className="size-[18px]" aria-hidden /></Link>}
          <button id="mobile-menu-trigger" ref={menuButtonRef} type="button" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => { setAccountOpen(false); setMenuOpen(open => !open); }} className={`${GLASS_BUTTON} size-11 lg:hidden`}>{menuOpen ? <Cross2Icon className="size-5" aria-hidden /> : <HamburgerMenuIcon className="size-5" aria-hidden />}</button>
        </div>
      </div>

        {showMobile && (
          <nav data-menu-open={menuOpen} inert={!menuOpen} id="mobile-navigation" aria-label="Mobile navigation" className="pb-5 pt-1 lg:hidden">
            <ul className="grid grid-cols-1 gap-2 min-[375px]:grid-cols-2 sm:grid-cols-3">
              {links.map(link => <MobileLink key={link.href} {...link} isActive={isActive(link.href)} onNavigate={closeMenu} />)}
              <li>
                <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-full px-4 text-sm font-medium hover:bg-secondary"
                  onClick={() => { closeMenu(); window.dispatchEvent(new Event("festoug:open-chat")); }}>
                  <ChatBubbleIcon aria-hidden className="size-[18px]" /> Ask Festo AI
                </button>
              </li>
              <li aria-hidden className="col-span-full mt-2 border-t border-border px-4 pt-3 text-xs font-medium uppercase tracking-[.08em] text-muted-foreground">More</li>
              {moreLinks.map(link => <MobileLink key={link.href} {...link} isActive={isActive(link.href)} onNavigate={closeMenu} />)}
              {!session?.user && !isPending && <li><Link prefetch={false} href="/auth/signin" onClick={closeMenu} className="liquid-press flex min-h-12 items-center rounded-full px-4 text-sm font-medium text-primary hover:bg-secondary">Sign in</Link></li>}
            </ul>
          </nav>
        )}
    </header>
  );
}
