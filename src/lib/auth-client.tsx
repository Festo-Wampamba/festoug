"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { SessionUser } from "@/lib/session";

type SessionPayload = { user: SessionUser } | null;

type SessionContextValue = {
  data: SessionPayload;
  isPending: boolean;
  refresh: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue>({
  data: null,
  isPending: true,
  refresh: async () => {},
});

const refreshListeners = new Set<() => Promise<void>>();

export async function refreshSession(): Promise<void> {
  await Promise.all(Array.from(refreshListeners, (fn) => fn()));
}

/**
 * Ends the local app session (POST /api/auth/logout) and navigates to
 * Zitadel's end-session endpoint so Zitadel signs the user out too.
 */
export async function signOut(): Promise<void> {
  let redirectUrl = "/";
  try {
    const res = await fetch("/api/auth/logout", { method: "POST" });
    if (res.ok) {
      const data = (await res.json()) as { redirectUrl?: string };
      if (data.redirectUrl) redirectUrl = data.redirectUrl;
    }
  } catch {
    // Fall back to home reload if the network call fails
  }
  window.location.assign(redirectUrl);
}

export function SessionProvider({
  children,
  initialUser,
}: {
  children: ReactNode;
  initialUser?: SessionUser | null;
}) {
  const [data, setData] = useState<SessionPayload>(
    initialUser ? { user: initialUser } : null
  );
  const [isPending, setIsPending] = useState(initialUser === undefined);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (!res.ok) {
        setData(null);
        return;
      }
      const payload = (await res.json()) as { user?: SessionUser | null };
      setData(payload.user ? { user: payload.user } : null);
    } catch {
      setData(null);
    } finally {
      setIsPending(false);
    }
  }, []);

  useEffect(() => {
    refreshListeners.add(refresh);
    // A missing HTTP-only session cookie definitively identifies guests.
    // Keep the explicit refresh listener for login and logout transitions.
    if (initialUser === null) {
      return () => { refreshListeners.delete(refresh); };
    }
    const controller = new AbortController();
    fetch("/api/auth/session", { cache: "no-store", signal: controller.signal })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .then((payload: { user?: SessionUser | null }) => {
        setData(payload.user ? { user: payload.user } : null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setData(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsPending(false);
      });
    return () => {
      controller.abort();
      refreshListeners.delete(refresh);
    };
  }, [initialUser, refresh]);

  const value = useMemo(
    () => ({ data, isPending, refresh }),
    [data, isPending, refresh]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
