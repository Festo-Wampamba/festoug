"use client";

import { SessionProvider } from "@/lib/auth-client";

export function Providers({ children, hasSession }: { children: React.ReactNode; hasSession: boolean }) {
  return <SessionProvider initialUser={hasSession ? undefined : null}>{children}</SessionProvider>;
}
