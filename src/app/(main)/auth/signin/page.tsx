import Link from "next/link";
import { EnterIcon } from "@radix-ui/react-icons";
import { BrandMark } from "@/components/brand/brand-logo";
import { safeCallbackUrl } from "@/lib/oidc";

const ERROR_MESSAGES: Record<string, string> = {
  unverified: "Verify your email address before signing in.",
  cancelled: "Sign-in was cancelled. You can try again below.",
  callback: "Sign-in could not be completed. Please try again.",
  login: "Could not reach the sign-in service. Please try again shortly.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  const errorMessage = params.error
    ? ERROR_MESSAGES[params.error] || ERROR_MESSAGES.callback
    : null;

  const loginHref = `/api/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  return (
    <div className="flex min-h-[60dvh] items-center justify-center py-8">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandMark variant="tile" className="mb-4 size-11" />
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Sign in to FestoUG
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Continue with your email, passkey, Google, or GitHub on our sign-in page.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-center text-sm text-destructive"
          >
            {errorMessage}
          </div>
        )}

        <a
          href={loginHref}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-base font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
        >
          <EnterIcon className="size-4" aria-hidden />
          Continue to sign in
        </a>

        <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
          New here? You can create an account on the next screen, or{" "}
          <Link href="/" className="text-primary underline-offset-4 hover:underline">
            return home
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
