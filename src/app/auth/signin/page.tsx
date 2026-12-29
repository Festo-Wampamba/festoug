import { safeCallbackUrl } from "@/lib/oidc";
import { isCustomLoginEnabled } from "@/lib/zitadel-session";
import { CabinAuthCard } from "@/components/auth/cabin-auth-card";

const ERROR_MESSAGES: Record<string, string> = {
  unverified: "Verify your email address before signing in.",
  cancelled: "Sign-in was cancelled. You can try again below.",
  callback: "Sign-in could not be completed. Please try again.",
  login: "Could not reach the sign-in service. Please try again shortly.",
};

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Sign In",
  description: "Sign in or create your FestoUG account.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const params = await searchParams;
  const callbackUrl = safeCallbackUrl(params.callbackUrl);
  const initialError = params.error
    ? ERROR_MESSAGES[params.error] || ERROR_MESSAGES.callback
    : null;

  return (
    <CabinAuthCard
      callbackUrl={callbackUrl}
      initialError={initialError}
      directAuthEnabled={isCustomLoginEnabled()}
    />
  );
}
