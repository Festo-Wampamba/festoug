import crypto from "node:crypto";
import { isHttpsOrigin } from "@/lib/session";

const MFA_COOKIE_NAME_HTTPS = "__Host-festoug_mfa_tx";
const MFA_COOKIE_NAME_HTTP = "festoug_mfa_tx";
export const MFA_TX_TTL_SECONDS = 300; // 5 minutes

export function getMfaTxCookieName(): string {
  return isHttpsOrigin() ? MFA_COOKIE_NAME_HTTPS : MFA_COOKIE_NAME_HTTP;
}

export function isCustomLoginEnabled(): boolean {
  return Boolean(
    process.env.ZITADEL_LOGIN_PAT?.trim() &&
      process.env.ZITADEL_ISSUER?.trim() &&
      process.env.ZITADEL_ORG_ID?.trim()
  );
}

function getZitadelBase(): { baseUrl: string; pat: string; orgId: string; projectId: string } {
  const issuer = process.env.ZITADEL_ISSUER?.trim();
  const pat = process.env.ZITADEL_LOGIN_PAT?.trim();
  const orgId = process.env.ZITADEL_ORG_ID?.trim();
  const projectId = process.env.ZITADEL_PROJECT_ID?.trim() ?? "";
  if (!issuer || !pat || !orgId) {
    throw new Error("ZITADEL_ISSUER, ZITADEL_LOGIN_PAT, and ZITADEL_ORG_ID are required.");
  }
  const internalUrl = process.env.ZITADEL_INTERNAL_API_URL?.trim();
  return {
    baseUrl: (internalUrl || issuer).replace(/\/+$/, ""),
    pat,
    orgId,
    projectId,
  };
}

async function zitadelFetch<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<{ ok: true; data: T } | { ok: false; status: number; message: string }> {
  const { baseUrl, pat } = getZitadelBase();
  // Node fetch drops forbidden `Host` headers, so ZITADEL_INTERNAL_API_URL should only be
  // set when pointing at a proxy that preserves the issuer Host; otherwise calls hit ZITADEL_ISSUER directly.
  const res = await fetch(`${baseUrl}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${pat}`,
      "Content-Type": "application/json",
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = {};
  }

  if (!res.ok) {
    const msg =
      typeof json.message === "string" ? json.message : `Zitadel API error (${res.status})`;
    return { ok: false, status: res.status, message: msg };
  }
  return { ok: true, data: json as T };
}

export interface ZitadelUserRecord {
  userId: string;
  username?: string;
  state?: string;
  human?: {
    profile?: { displayName?: string; givenName?: string; familyName?: string };
    email?: { email?: string; isVerified?: boolean };
  };
}

export interface ZitadelSessionInfo {
  session?: {
    id?: string;
    factors?: {
      user?: { id?: string; loginName?: string; displayName?: string };
      password?: { verifiedAt?: string };
      totp?: { verifiedAt?: string };
    };
  };
}

export async function findHumanByEmail(email: string): Promise<ZitadelUserRecord | null> {
  const { orgId } = getZitadelBase();
  const res = await zitadelFetch<{ result?: ZitadelUserRecord[] }>("/v2/users", {
    method: "POST",
    body: {
      queries: [
        { organizationIdQuery: { organizationId: orgId } },
        { emailQuery: { emailAddress: email.toLowerCase(), method: "TEXT_QUERY_METHOD_EQUALS_IGNORE_CASE" } },
      ],
    },
  });
  if (!res.ok) return null;
  return res.data.result?.[0] ?? null;
}

export async function findHumanByUsername(username: string): Promise<ZitadelUserRecord | null> {
  const { orgId } = getZitadelBase();
  const res = await zitadelFetch<{ result?: ZitadelUserRecord[] }>("/v2/users", {
    method: "POST",
    body: {
      queries: [
        { organizationIdQuery: { organizationId: orgId } },
        { userNameQuery: { userName: username, method: "TEXT_QUERY_METHOD_EQUALS_IGNORE_CASE" } },
      ],
    },
  });
  if (!res.ok) return null;
  return res.data.result?.[0] ?? null;
}

export async function getUserById(userId: string): Promise<ZitadelUserRecord | null> {
  const res = await zitadelFetch<{ user?: ZitadelUserRecord }>(`/v2/users/${encodeURIComponent(userId)}`);
  if (!res.ok) return null;
  return res.data.user ?? null;
}

export async function getUserAuthMethods(userId: string): Promise<string[]> {
  const res = await zitadelFetch<{ authMethodTypes?: string[] }>(
    `/v2/users/${encodeURIComponent(userId)}/authentication_methods`
  );
  if (!res.ok) return [];
  return res.data.authMethodTypes ?? [];
}

export async function hasAdminProjectGrant(userId: string): Promise<boolean> {
  const { orgId, projectId } = getZitadelBase();
  // Fail closed when ZITADEL_PROJECT_ID is unset so an `admin` role on an unrelated
  // Lupora Tech project in the same Zitadel instance can never grant FestoUG admin access.
  if (!projectId) return false;

  const res = await zitadelFetch<{
    result?: Array<{ projectId?: string; roleKeys?: string[]; state?: string }>;
  }>("/management/v1/users/grants/_search", {
    method: "POST",
    body: {
      queries: [
        { userIdQuery: { userId } },
        { projectIdQuery: { projectId } },
      ],
    },
  });
  if (!res.ok) {
    // Fallback: try v2/authorizations if management v1 isn't enabled
    const v2 = await zitadelFetch<{
      result?: Array<{ projectId?: string; roles?: string[]; organizationId?: string; state?: string }>;
    }>("/v2/authorizations", {
      method: "POST",
      body: {
        filters: [
          { userId: { id: userId } },
          { organizationId: { id: orgId } },
          { projectId: { id: projectId } },
        ],
      },
    });
    if (!v2.ok) return false;
    return (v2.data.result ?? []).some(
      (a) =>
        a.projectId === projectId &&
        (!a.state || a.state === "AUTHORIZATION_STATE_ACTIVE") &&
        (a.roles ?? []).includes("admin")
    );
  }
  return (res.data.result ?? []).some(
    (g) =>
      g.projectId === projectId &&
      g.state === "USER_GRANT_STATE_ACTIVE" &&
      (g.roleKeys ?? []).includes("admin")
  );
}

export async function createPasswordSession(loginName: string, password: string) {
  return zitadelFetch<{ sessionId: string; sessionToken: string }>("/v2/sessions", {
    method: "POST",
    body: {
      checks: {
        user: { loginName },
        password: { password },
      },
    },
  });
}

export async function getSessionInfo(sessionId: string) {
  return zitadelFetch<ZitadelSessionInfo>(`/v2/sessions/${encodeURIComponent(sessionId)}`);
}

export async function verifySessionTotp(sessionId: string, sessionToken: string, code: string) {
  return zitadelFetch<{ sessionToken: string }>(`/v2/sessions/${encodeURIComponent(sessionId)}`, {
    method: "PATCH",
    body: {
      sessionToken,
      checks: {
        totp: { code: code.trim() },
      },
    },
  });
}

export async function registerHumanUser(params: {
  name: string;
  email: string;
  password: string;
}) {
  const { orgId } = getZitadelBase();
  const parts = params.name.trim().split(/\s+/);
  const givenName = parts[0] || params.name.trim();
  const familyName = parts.slice(1).join(" ") || givenName;

  return zitadelFetch<{ userId: string }>("/v2/users/human", {
    method: "POST",
    body: {
      organization: { orgId },
      profile: {
        givenName,
        familyName,
        displayName: params.name.trim(),
      },
      email: {
        email: params.email.trim().toLowerCase(),
        isVerified: false,
      },
      password: {
        password: params.password,
        changeRequired: false,
      },
    },
  });
}

export async function triggerPasswordReset(userId: string) {
  return zitadelFetch<Record<string, unknown>>(
    `/v2/users/${encodeURIComponent(userId)}/password_reset`,
    {
      method: "POST",
      body: {
        sendLink: {},
      },
    }
  );
}

// ─── Sealed short-lived MFA challenge cookie (AES-256-GCM) ───────────────────

export interface MfaChallengePayload {
  sessionId: string;
  sessionToken: string;
  userId: string;
  callbackUrl: string;
  createdAt: number;
}

function getMfaSealKey(): Buffer {
  const secret =
    process.env.SESSION_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    process.env.ZITADEL_CLIENT_SECRET?.trim();
  if (!secret) throw new Error("SESSION_SECRET is required for MFA cookies.");
  return crypto.createHash("sha256").update(`festoug-mfa-tx:${secret}`).digest();
}

export function sealMfaChallenge(payload: MfaChallengePayload): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getMfaSealKey(), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(payload), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), ct]).toString("base64url");
}

export function unsealMfaChallenge(sealed: string | undefined): MfaChallengePayload | null {
  if (!sealed) return null;
  try {
    const buf = Buffer.from(sealed, "base64url");
    if (buf.length < 29) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const ct = buf.subarray(28);
    const decipher = crypto.createDecipheriv("aes-256-gcm", getMfaSealKey(), iv);
    decipher.setAuthTag(tag);
    const parsed = JSON.parse(Buffer.concat([decipher.update(ct), decipher.final()]).toString("utf8")) as Partial<MfaChallengePayload>;
    if (
      typeof parsed.sessionId !== "string" ||
      typeof parsed.sessionToken !== "string" ||
      typeof parsed.userId !== "string" ||
      typeof parsed.callbackUrl !== "string" ||
      typeof parsed.createdAt !== "number"
    ) {
      return null;
    }
    if (Date.now() - parsed.createdAt > MFA_TX_TTL_SECONDS * 1000) return null;
    return parsed as MfaChallengePayload;
  } catch {
    return null;
  }
}
