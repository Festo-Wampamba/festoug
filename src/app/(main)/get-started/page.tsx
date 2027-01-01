import { Metadata } from 'next';
import { Suspense } from 'react';
import { ScopingForm } from '@/components/marketing/scoping-form';
import { CheckCircledIcon, ClockIcon, TargetIcon } from '@radix-ui/react-icons';

export const metadata: Metadata = {
  title: 'Project Scoping | FestoUG',
  description: 'Submit your project details for scoping and premium service engagement.',
};

function ScopingFormFallback() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="min-h-[60rem] rounded-2xl border-0 border-border bg-card p-6 sm:border sm:p-7 2xl:p-9"
    >
      <span className="sr-only">Loading project form…</span>
      <div aria-hidden className="space-y-10 motion-safe:animate-pulse">
        <div className="space-y-6">
          <div className="h-8 w-44 rounded bg-muted" />
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="h-[84px] rounded-xl bg-muted" />
            <div className="h-[84px] rounded-xl bg-muted" />
            <div className="h-[84px] rounded-xl bg-muted sm:col-span-2" />
          </div>
        </div>
        <div className="space-y-6">
          <div className="h-8 w-40 rounded bg-muted" />
          <div className="h-[84px] rounded-xl bg-muted" />
          <div className="h-[84px] rounded-xl bg-muted" />
        </div>
        <div className="space-y-6">
          <div className="h-8 w-36 rounded bg-muted" />
          <div className="h-48 rounded-xl bg-muted" />
        </div>
        <div className="h-14 rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export default function GetStartedPage() {
  return (
    <div>
      {/* Page Header */}
      <header className="mb-12 max-w-[65ch] border-b border-border pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.1em] text-primary">Project scoping</p>
        <h1 className="font-editorial mt-2 text-4xl text-foreground sm:text-6xl">
          Let&apos;s build <em className="italic">something great</em>.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          Please provide some details about your upcoming project or engineering needs.
          This helps me understand your vision and prepare an accurate proposal and timeline.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-10">
        {/* Form Column */}
        <div className="w-full">
          <div className="min-h-[60rem]">
            <Suspense fallback={<ScopingFormFallback />}>
              <ScopingForm />
            </Suspense>
          </div>
        </div>

        {/* Sidebar Info Column */}
        <div className="w-full">
          <aside className="bg-card text-card-foreground border border-border rounded-3xl p-6 md:p-8">
            <h2 className="font-editorial mb-6 border-b border-border pb-4 text-3xl text-foreground">
              What Happens Next?
            </h2>
            
            <ul className="space-y-6">
              <li className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex justify-center items-center shrink-0">
                  <ClockIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-foreground font-medium mb-1">24-Hour Review</h3>
                  <p className="text-muted-foreground text-base leading-relaxed">I will review your requirements and get back to you within one business day.</p>
                </div>
              </li>
              
              <li className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex justify-center items-center shrink-0">
                  <TargetIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-foreground font-medium mb-1">Project Alignment</h3>
                  <p className="text-muted-foreground text-base leading-relaxed">We&apos;ll jump on a quick discovery call to ensure our goals and technical approaches align perfectly.</p>
                </div>
              </li>
              
              <li className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex justify-center items-center shrink-0">
                  <CheckCircledIcon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-foreground font-medium mb-1">Proposal & Deposit</h3>
                  <p className="text-muted-foreground text-base leading-relaxed">You&apos;ll receive a detailed proposal. Upon paying the secure deposit, development begins immediately.</p>
                </div>
              </li>
            </ul>
            
            <div className="mt-8 pt-6 border-t border-border">
              <p className="text-muted-foreground text-sm leading-relaxed">
                Every engagement starts with clear scope, direct communication, and maintainable handoff — built to run smoothly in production.
              </p>
            </div>
          </aside>
        </div>
      </div>

    </div>
  );
}
