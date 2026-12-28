import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { maintenanceTrials } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getSubscriptionCheckoutUrl } from "@/lib/payments/lemonsqueezy";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ id?: string }>;
}

export default async function TrialSubscribePage({ searchParams }: Props) {
  const { id } = await searchParams;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/auth/signin?callbackUrl=/trial/subscribe${id ? `?id=${id}` : ""}`);
  }

  if (!id) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 text-center py-20">
        <AlertTriangle className="w-10 h-10 text-amber-700 dark:text-amber-400 mx-auto mb-4" />
        <h1 className="text-white-2 text-2xl font-semibold mb-3">Invalid link</h1>
        <p className="text-light-gray text-sm mb-6">This subscribe link is missing a trial ID.</p>
        <Link href="/services" className="text-orange-yellow-crayola hover:underline text-sm">← Back to Services</Link>
      </div>
    );
  }

  const trial = await db.query.maintenanceTrials.findFirst({
    where: and(
      eq(maintenanceTrials.id, id),
      eq(maintenanceTrials.userId, session.user.id)
    ),
  });

  if (!trial) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 text-center py-20">
        <AlertTriangle className="w-10 h-10 text-red-700 dark:text-red-400 mx-auto mb-4" />
        <h1 className="text-white-2 text-2xl font-semibold mb-3">Trial not found</h1>
        <p className="text-light-gray text-sm mb-6">This link doesn&apos;t match your account.</p>
        <Link href="/dashboard/subscription" className="text-orange-yellow-crayola hover:underline text-sm">Go to Dashboard →</Link>
      </div>
    );
  }

  if (trial.status === "CONVERTED") {
    redirect("/dashboard/subscription");
  }

  if (trial.status === "EXPIRED" || new Date() > trial.trialEndsAt) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 text-center py-20">
        <AlertTriangle className="w-10 h-10 text-amber-700 dark:text-amber-400 mx-auto mb-4" />
        <h1 className="text-white-2 text-2xl font-semibold mb-3">Trial expired</h1>
        <p className="text-light-gray text-sm mb-6">Your 14-day trial has ended. Start a new trial to continue.</p>
        <Link
          href="/trial/onboarding"
          className="inline-flex items-center justify-center bg-primary text-primary-foreground px-6 py-3 rounded-full font-medium hover:opacity-90 transition-opacity"
        >
          Start a New Trial
        </Link>
      </div>
    );
  }

  if (trial.plan === "ENTERPRISE") {
    redirect("/contact");
  }

  let checkoutUrl: string;
  try {
    checkoutUrl = await getSubscriptionCheckoutUrl(
      trial.plan as "BASIC" | "PRO",
      "ANNUAL",
      session.user.id,
      trial.id
    );
  } catch (err) {
    return (
      <div className="max-w-xl mx-auto px-5 sm:px-8 text-center py-20">
        <AlertTriangle className="w-10 h-10 text-red-700 dark:text-red-400 mx-auto mb-4" />
        <h1 className="text-white-2 text-2xl font-semibold mb-3">Checkout unavailable</h1>
        <p className="text-light-gray text-sm mb-2">
          We couldn&apos;t generate your checkout link. This is usually a configuration issue on our end.
        </p>
        <p className="text-light-gray-70 text-xs mb-6 font-mono bg-jet/40 px-3 py-2 rounded-lg">
          {err instanceof Error ? err.message : "Unknown error"}
        </p>
        <p className="text-light-gray text-sm mb-6">
          Please contact us directly and we&apos;ll get you set up manually.
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center justify-center bg-primary text-primary-foreground px-6 py-3 rounded-full font-medium hover:opacity-90 transition-opacity"
        >
          Contact Us →
        </Link>
      </div>
    );
  }

  redirect(checkoutUrl);
}
