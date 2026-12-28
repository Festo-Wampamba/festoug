import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { ToastProvider } from "@/components/ui/toast-provider";
import { BrandLockup } from "@/components/brand/brand-logo";
import { BackToTop } from "@/components/ui/back-to-top";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <Navbar />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <footer className="contrast-band mt-16 border-t border-[var(--contrast-band-border)]">
          <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8">
            <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
              <div className="sm:col-span-2 lg:col-span-1">
                <Link href="/" aria-label="FestoUG Home" className="inline-flex items-center text-[var(--contrast-band-foreground)]">
                  <BrandLockup className="h-8 w-auto" />
                </Link>
                <p className="mt-4 max-w-[32ch] text-sm leading-relaxed text-[var(--contrast-band-muted)]">
                  Full-stack software engineering, systems administration, and reliable self-hosted infrastructure from Kampala, Uganda.
                </p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--contrast-band-foreground)]">
                  Explore
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-[var(--contrast-band-muted)]">
                  <li><Link href="/" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Home</Link></li>
                  <li><Link href="/portfolio" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Work &amp; Case Studies</Link></li>
                  <li><Link href="/services" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Services</Link></li>
                  <li><Link href="/resume" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Resume &amp; Skills</Link></li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--contrast-band-foreground)]">
                  Resources
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-[var(--contrast-band-muted)]">
                  <li><Link href="/store" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Templates &amp; Kits</Link></li>
                  <li><Link href="/blog" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Blog</Link></li>
                  <li><Link href="/get-started" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Start a Project</Link></li>
                  <li><Link href="/auth/signin" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Sign In</Link></li>
                </ul>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--contrast-band-foreground)]">
                  Connect
                </p>
                <ul className="mt-4 space-y-2.5 text-sm text-[var(--contrast-band-muted)]">
                  <li><Link href="/contact" className="hover:text-[var(--contrast-band-foreground)] transition-colors">Contact Page</Link></li>
                  <li><a href="https://github.com/Festo-Wampamba" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--contrast-band-foreground)] transition-colors">GitHub</a></li>
                  <li><a href="https://www.youtube.com/channel/UCSiPOa3Vowwi42t1BysexmQ" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--contrast-band-foreground)] transition-colors">YouTube</a></li>
                  <li>Kampala, Uganda · Remote worldwide</li>
                </ul>
              </div>
            </div>

            <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[var(--contrast-band-border)] pt-6 text-xs text-[var(--contrast-band-muted)] sm:flex-row">
              <p>© {new Date().getFullYear()} FestoUG · Festo Wampamba. Built &amp; self-hosted in Kampala.</p>
              <p>Zero fabricated metrics. Real shipped work.</p>
            </div>
          </div>
        </footer>
        <BackToTop />
      </div>
    </ToastProvider>
  );
}
