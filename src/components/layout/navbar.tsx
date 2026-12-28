"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRightIcon,
  BackpackIcon,
  ChevronDownIcon,
  Cross2Icon,
  DashboardIcon,
  EnterIcon,
  ExitIcon,
  GearIcon,
  HamburgerMenuIcon,
  LockClosedIcon,
  ReaderIcon,
} from "@radix-ui/react-icons";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { BrandLockup } from "@/components/brand/brand-logo";

const links = [
  { label: "Home", href: "/" },
  { label: "Work", href: "/portfolio" },
  { label: "Services", href: "/services" },
  { label: "Resume", href: "/resume" },
];

const moreLinks = [
  { label: "Templates", href: "/store", Icon: BackpackIcon },
  { label: "Blog", href: "/blog", Icon: ReaderIcon },
];

function UserAvatar({ user }: { user: { name?: string | null; image?: string | null } }) {
  return user.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.image} alt="" className="size-7 rounded-full object-cover" />
  ) : (
    <span className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
      {user.name?.charAt(0) || "U"}
    </span>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [previousPath, setPreviousPath] = useState(pathname);
  const headerRef = useRef<HTMLElement>(null);
  const moreRef = useRef<HTMLLIElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  if (pathname !== previousPath) {
    setPreviousPath(pathname);
    setMenuOpen(false);
    setMoreOpen(false);
    setAccountOpen(false);
  }

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!moreOpen && !accountOpen && !menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!moreRef.current?.contains(target)) setMoreOpen(false);
      if (!accountRef.current?.contains(target)) setAccountOpen(false);
      if (!headerRef.current?.contains(target)) setMenuOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMoreOpen(false);
        setAccountOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [moreOpen, accountOpen, menuOpen]);

  const isActive = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));
  const isMoreActive = moreLinks.some((m) => isActive(m.href));

  return (
    <header
      ref={headerRef}
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        isScrolled
          ? "border-b border-border bg-background/95 backdrop-blur-md"
          : "border-b border-transparent bg-background"
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link href="/" aria-label="FestoUG home" className="inline-flex shrink-0 items-center text-foreground">
          <BrandLockup className="h-8 w-auto" />
        </Link>

        {/* Center links — clean editorial spacing, no heavy pill container */}
        <nav aria-label="Main navigation" className="hidden lg:block">
          <ul className="flex items-center gap-7">
            {links.map(({ label, href }) => {
              const active = isActive(href);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`relative inline-flex min-h-11 items-center text-sm font-medium transition-colors ${
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {label}
                    {active && (
                      <span aria-hidden className="absolute inset-x-0 bottom-2 h-0.5 rounded-full bg-primary" />
                    )}
                  </Link>
                </li>
              );
            })}
            <li ref={moreRef} className="relative">
              <button
                type="button"
                aria-expanded={moreOpen}
                onClick={() => setMoreOpen((v) => !v)}
                className={`relative inline-flex min-h-11 items-center gap-1 text-sm font-medium transition-colors ${
                  isMoreActive ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                More
                <ChevronDownIcon className={`size-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`} aria-hidden />
                {isMoreActive && (
                  <span aria-hidden className="absolute inset-x-0 bottom-2 h-0.5 rounded-full bg-primary" />
                )}
              </button>
              {moreOpen && (
                <ul className="absolute right-0 top-full mt-2 w-44 rounded-xl border border-border bg-popover p-1.5 shadow-lg">
                  {moreLinks.map(({ label, href, Icon }) => (
                    <li key={href}>
                      <Link
                        href={href}
                        className={`flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors hover:bg-muted ${
                          isActive(href) ? "font-semibold text-primary" : "text-popover-foreground"
                        }`}
                      >
                        <Icon className="size-4" aria-hidden />
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          </ul>
        </nav>

        {/* Right actions */}
        <div className="flex shrink-0 items-center gap-2.5">
          <ThemeToggle />
          {isPending ? (
            <div aria-hidden className="size-10" />
          ) : session?.user ? (
            <div ref={accountRef} className="relative">
              <button
                type="button"
                aria-label="Account menu"
                aria-expanded={accountOpen}
                onClick={() => {
                  setMenuOpen(false);
                  setAccountOpen((v) => !v);
                }}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-border bg-card px-2 pr-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40"
              >
                <UserAvatar user={session.user} />
                <span className="hidden max-w-24 truncate sm:inline">
                  {session.user.name?.split(" ")[0] || "Account"}
                </span>
              </button>
              {accountOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-border bg-popover p-2 shadow-lg">
                  <div className="mb-1 border-b border-border px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-popover-foreground">{session.user.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{session.user.email}</p>
                  </div>
                  {session.user.role === "ADMIN" ? (
                    <Link href="/admin" className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-muted">
                      <LockClosedIcon aria-hidden /> Admin panel
                    </Link>
                  ) : (
                    <>
                      <Link href="/dashboard" className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-muted">
                        <DashboardIcon aria-hidden /> Dashboard
                      </Link>
                      <Link href="/dashboard/settings" className="flex min-h-10 items-center gap-2.5 rounded-lg px-3 text-sm hover:bg-muted">
                        <GearIcon aria-hidden /> Settings
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      void signOut();
                    }}
                    className="mt-1 flex min-h-10 w-full items-center gap-2.5 rounded-lg border-t border-border px-3 text-left text-sm text-destructive hover:bg-destructive/10"
                  >
                    <ExitIcon aria-hidden /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/auth/signin"
              aria-label="Sign in"
              title="Sign in"
              className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary/40"
            >
              <EnterIcon className="size-4" aria-hidden />
            </Link>
          )}
          <Link
            href="/contact"
            className="hidden min-h-10 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 sm:inline-flex"
          >
            Let&apos;s Talk
            <ArrowRightIcon className="size-3.5" aria-hidden />
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => {
              setAccountOpen(false);
              setMenuOpen((v) => !v);
            }}
            className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card text-foreground lg:hidden"
          >
            {menuOpen ? <Cross2Icon className="size-4" /> : <HamburgerMenuIcon className="size-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav aria-label="Mobile navigation" className="border-t border-border bg-background px-5 py-4 lg:hidden">
          <ul className="space-y-1">
            {[...links, ...moreLinks.map((m) => ({ label: m.label, href: m.href }))].map(({ label, href }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={`flex min-h-11 items-center rounded-xl px-4 text-sm font-medium ${
                    isActive(href) ? "bg-secondary text-primary" : "text-foreground hover:bg-muted"
                  }`}
                >
                  {label}
                </Link>
              </li>
            ))}
            <li className="pt-2">
              <Link
                href="/contact"
                className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-foreground px-4 text-sm font-medium text-background"
              >
                Let&apos;s Talk <ArrowRightIcon className="size-3.5" aria-hidden />
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
