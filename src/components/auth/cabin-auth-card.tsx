"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, User } from "lucide-react";
import { BrandMark } from "@/components/brand/brand-logo";

type AuthMode = "signin" | "signup" | "forgot" | "totp";

interface CabinAuthCardProps {
  callbackUrl: string;
  initialError?: string | null;
  directAuthEnabled: boolean;
}

function GoogleIcon() {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg className="size-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.11.79-.25.79-.55v-2.15c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.26 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function CabinAuthCard({
  callbackUrl,
  initialError,
  directAuthEnabled,
}: CabinAuthCardProps) {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [notice, setNotice] = useState<string | null>(null);

  const oidcHref = `/api/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`;

  function switchMode(next: AuthMode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    if (!directAuthEnabled) {
      // Full-page redirect required because /api/auth/login redirects cross-origin to Zitadel OIDC.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = oidcHref;
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/session-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, callbackUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed. Please try again.");
        return;
      }
      if (data.status === "mfa_required") {
        setMode("totp");
        setNotice("Enter the 6-digit code from your authenticator app.");
        return;
      }
      router.push(data.redirectTo || callbackUrl);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault();
    if (!directAuthEnabled) {
      // Full-page redirect required because /api/auth/login redirects cross-origin to Zitadel OIDC.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = oidcHref;
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/session-register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create account.");
        return;
      }
      setNotice(data.message || "Check your email to verify your account.");
      setMode("signin");
      setPassword("");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleTotp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/session-totp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid code.");
        return;
      }
      router.push(data.redirectTo || "/admin");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault();
    if (!directAuthEnabled) {
      // Full-page redirect required because /api/auth/login redirects cross-origin to Zitadel OIDC.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = oidcHref;
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/auth/session-forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Request failed.");
        return;
      }
      setNotice(data.message);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputClass =
    "h-12 w-full rounded-xl border border-white/15 bg-black/25 pl-11 pr-4 text-sm text-[#F5F3EF] placeholder:text-white/45 outline-none transition-colors focus:border-[#EFECE6]/60 focus:bg-black/35";

  return (
    <div className="relative flex min-h-dvh w-full items-end justify-center overflow-hidden bg-[#0E100C] px-4 pb-8 pt-40 sm:pb-12 lg:items-center lg:justify-end lg:px-10 lg:pr-[11vw] lg:py-10">
      {/* Owned golden-hour forest cabin architectural backdrop */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/login-cabin-backdrop.webp"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[48%_24%] lg:object-[32%_28%]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/20 via-black/20 to-black/75 lg:bg-gradient-to-r lg:from-black/15 lg:via-black/25 lg:to-black/65"
      />

      {/* Frosted glass card matching reference composition */}
      <div className="relative z-10 w-full max-w-[400px] rounded-[28px] border border-white/15 bg-[#1B1D17]/70 p-7 text-[#F5F3EF] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.8)] backdrop-blur-2xl sm:p-9">
        {/* Centered brand mark */}
        <div className="mb-7 flex justify-center">
          <Link href="/" aria-label="FestoUG Home" className="text-[#F5F3EF] transition-opacity hover:opacity-80">
            <BrandMark className="size-9" />
          </Link>
        </div>

        {/* Underline Tabs (Sign In / Sign Up) */}
        {(mode === "signin" || mode === "signup") && (
          <div className="mb-7 grid grid-cols-2 border-b border-white/12">
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className={`relative pb-3 text-center text-sm font-medium transition-colors ${
                mode === "signin" ? "text-[#F5F3EF]" : "text-white/50 hover:text-white/80"
              }`}
            >
              Sign In
              {mode === "signin" && (
                <span aria-hidden className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-[#EFECE6]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => switchMode("signup")}
              className={`relative pb-3 text-center text-sm font-medium transition-colors ${
                mode === "signup" ? "text-[#F5F3EF]" : "text-white/50 hover:text-white/80"
              }`}
            >
              Sign Up
              {mode === "signup" && (
                <span aria-hidden className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-[#EFECE6]" />
              )}
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-red-400/35 bg-red-950/50 px-4 py-2.5 text-center text-xs text-red-200">
            {error}
          </div>
        )}
        {notice && (
          <div role="status" className="mb-5 rounded-xl border border-emerald-400/30 bg-emerald-950/45 px-4 py-2.5 text-center text-xs text-emerald-100">
            {notice}
          </div>
        )}

        {/* ─── SIGN IN ─── */}
        {mode === "signin" && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label htmlFor="auth-email" className="mb-2 block text-xs font-medium text-white/85">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" aria-hidden />
                <input
                  id="auth-email"
                  type="text"
                  autoComplete="username"
                  required={directAuthEnabled}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="mb-2 block text-xs font-medium text-white/85">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" aria-hidden />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required={directAuthEnabled}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/55 transition-colors hover:text-[#F5F3EF]"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => switchMode("forgot")}
                className="text-xs text-white/75 underline underline-offset-4 transition-colors hover:text-[#F5F3EF]"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#EFECE6] text-sm font-semibold text-[#141612] transition-opacity hover:opacity-92 disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Sign In
            </button>
          </form>
        )}

        {/* ─── SIGN UP ─── */}
        {mode === "signup" && (
          <form onSubmit={handleSignUp} className="space-y-4">
            <div>
              <label htmlFor="auth-name" className="mb-2 block text-xs font-medium text-white/85">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" aria-hidden />
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  required={directAuthEnabled}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-signup-email" className="mb-2 block text-xs font-medium text-white/85">
                Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" aria-hidden />
                <input
                  id="auth-signup-email"
                  type="email"
                  autoComplete="email"
                  required={directAuthEnabled}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label htmlFor="auth-signup-password" className="mb-2 block text-xs font-medium text-white/85">
                Password <span className="text-white/45">(12+ characters)</span>
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" aria-hidden />
                <input
                  id="auth-signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={12}
                  required={directAuthEnabled}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/55 transition-colors hover:text-[#F5F3EF]"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#EFECE6] text-sm font-semibold text-[#141612] transition-opacity hover:opacity-92 disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Create Account
            </button>
          </form>
        )}

        {/* ─── TOTP 2-FACTOR ─── */}
        {mode === "totp" && (
          <form onSubmit={handleTotp} className="space-y-4">
            <div className="text-center">
              <h1 className="text-lg font-semibold text-[#F5F3EF]">Two-factor verification</h1>
              <p className="mt-1 text-xs text-white/60">Enter the 6-digit code from your authenticator app.</p>
            </div>
            <div className="relative">
              <ShieldCheck className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" aria-hidden />
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className={`${inputClass} tracking-[0.25em] font-mono text-center`}
              />
            </div>
            <button
              type="submit"
              disabled={busy || totpCode.length !== 6}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#EFECE6] text-sm font-semibold text-[#141612] transition-opacity hover:opacity-92 disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Verify &amp; Continue
            </button>
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="w-full text-center text-xs text-white/60 hover:text-[#F5F3EF]"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {/* ─── FORGOT PASSWORD ─── */}
        {mode === "forgot" && (
          <form onSubmit={handleForgot} className="space-y-4">
            <div className="text-center">
              <h1 className="text-lg font-semibold text-[#F5F3EF]">Reset password</h1>
              <p className="mt-1 text-xs text-white/60">We&apos;ll email you a secure password reset link.</p>
            </div>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-white/45" aria-hidden />
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#EFECE6] text-sm font-semibold text-[#141612] transition-opacity hover:opacity-92 disabled:opacity-60"
            >
              {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Send Reset Link
            </button>
            <button
              type="button"
              onClick={() => switchMode("signin")}
              className="w-full text-center text-xs text-white/60 hover:text-[#F5F3EF]"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {/* Divider + OAuth buttons (exact visual rhythm of reference) */}
        {(mode === "signin" || mode === "signup") && (
          <>
            <div className="my-6 flex items-center gap-3 text-xs text-white/45">
              <span className="h-px flex-1 bg-white/12" aria-hidden />
              <span>or continue with</span>
              <span className="h-px flex-1 bg-white/12" aria-hidden />
            </div>

            <div className="space-y-2.5">
              <a
                href={oidcHref}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/18 bg-white/[0.03] text-sm font-medium text-[#F5F3EF] transition-colors hover:bg-white/[0.08]"
              >
                <GoogleIcon />
                Continue with Google
              </a>
              <a
                href={oidcHref}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-white/18 bg-white/[0.03] text-sm font-medium text-[#F5F3EF] transition-colors hover:bg-white/[0.08]"
              >
                <GitHubIcon />
                Continue with GitHub
              </a>
            </div>

            <p className="mt-7 text-center text-xs text-white/60">
              {mode === "signin" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signup")}
                    className="font-semibold text-[#F5F3EF] hover:underline underline-offset-4"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("signin")}
                    className="font-semibold text-[#F5F3EF] hover:underline underline-offset-4"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
