import crypto from "node:crypto";
import * as client from "openid-client";
import { isHttpsOrigin } from "@/lib/session";

const ZITADEL_ROLES_CLAIM = "urn:zitadel:iam:org:project:roles";
const MFA_AMR_VALUES = new Set([
  "mfa",
  "otp",
  "totp",
  "hwk",
  "swk",
  "u2f",
  "webauthn",
  "passkey",
  "multi_factor",
]);

export const OIDC_TX_TTL_SECONDS = 600; // 10 minutes

export function getOidcTxCookieName(): string {
  return isHttpsOrigin() ? "__Host-festoug_oidc" : "festoug_oidc";
}

export type OidcTransaction = {
  state: string;
  nonce: string;
  codeVerifier: string;
  callbackUrl: string;
  createdAt: number;
};

export type ResolvedZitadelIdentity =
  | {
      ok: true;
      sub: string;
      email: string;
      name: string;
      image: string | null;
      role: "ADMIN" | "CUSTOMER";
      hasMfa: boolean;
    }
  | {
      ok: false;
      reason: "missing_claims" | "unverified_email";
    };

/**
 * Only allow relative same-origin redirect paths (blocks `//evil.com`, `/\evil.com`, full URLs).
 */
export function safeCallbackUrl(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/")) return fallback;
  if (raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}

export function hasMfaInAmr(amr: unknown): boolean {
  if (!Array.isArray(amr)) return false;
  return amr.some(
    (entry) => typeof entry === "string" && MFA_AMR_VALUES.has(entry.toLowerCase())
  );
}

/**
 * Pure claim validator & role resolver for Zitadel ID tokens.
 * - Refuses unverified emails (`email_verified !== true`).
 * - Grants ADMIN only when the project roles claim includes `admin` AND `amr` proves MFA.
 */
export function resolveZitadelIdentity(
  claims: Record<string, unknown>
): ResolvedZitadelIdentity {
  const sub = typeof claims.sub === "string" ? claims.sub.trim() : "";
  const rawEmail = typeof claims.email === "string" ? claims.email.trim().toLowerCase() : "";

  if (!sub || !rawEmail) {
    return { ok: false, reason: "missing_claims" };
  }

  if (claims.email_verified !== true) {
    return { ok: false, reason: "unverified_email" };
  }

  const name =
    (typeof claims.name === "string" && claims.name.trim()) ||
    [claims.given_name, claims.family_name]
      .filter((part): part is string => typeof part === "string" && part.trim().length > 0)
      .join(" ") ||
    (typeof claims.preferred_username === "string" && claims.preferred_username.trim()) ||
    rawEmail.split("@")[0] ||
    "User";

  const image =
    typeof claims.picture === "string" && claims.picture.trim().length > 0
      ? claims.picture.trim()
      : null;

  const rawRoles = claims[ZITADEL_ROLES_CLAIM];
  const hasAdminRole =
    rawRoles !== null &&
    typeof rawRoles === "object" &&
    !Array.isArray(rawRoles) &&
    Object.prototype.hasOwnProperty.call(rawRoles, "admin");

  const hasMfa = hasMfaInAmr(claims.amr);
  const role: "ADMIN" | "CUSTOMER" = hasAdminRole && hasMfa ? "ADMIN" : "CUSTOMER";

  return {
    ok: true,
    sub,
    email: rawEmail,
    name,
    image,
    role,
    hasMfa,
  };
}

function getTxEncryptionKey(): Buffer {
  const secret =
    process.env.SESSION_SECRET?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    process.env.ZITADEL_CLIENT_SECRET?.trim();
  if (!secret) {
    throw new Error("SESSION_SECRET or AUTH_SECRET must be configured for OIDC cookies.");
  }
  return crypto.createHash("sha256").update(`festoug-oidc-tx:${secret}`).digest();
}

export function sealOidcTransaction(tx: OidcTransaction): string {
  const key = getTxEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(tx), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, ciphertext]).toString("base64url");
}

export function unsealOidcTransaction(sealed: string | undefined): OidcTransaction | null {
  if (!sealed) return null;
  try {
    const buf = Buffer.from(sealed, "base64url");
    if (buf.length < 29) return null;
    const iv = buf.subarray(0, 12);
    const tag = buf.subarray(12, 28);
    const ciphertext = buf.subarray(28);

    const decipher = crypto.createDecipheriv("aes-256-gcm", getTxEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString(
      "utf8"
    );
    const parsed = JSON.parse(plaintext) as Partial<OidcTransaction>;

    if (
      typeof parsed.state !== "string" ||
      typeof parsed.nonce !== "string" ||
      typeof parsed.codeVerifier !== "string" ||
      typeof parsed.callbackUrl !== "string" ||
      typeof parsed.createdAt !== "number"
    ) {
      return null;
    }

    if (Date.now() - parsed.createdAt > OIDC_TX_TTL_SECONDS * 1000) {
      return null;
    }

    return parsed as OidcTransaction;
  } catch {
    return null;
  }
}

export function buildOidcScopes(orgId?: string | null): string {
  const scopes = ["openid", "profile", "email"];
  const trimmedOrgId = orgId?.trim();
  if (trimmedOrgId) {
    scopes.push(`urn:zitadel:iam:org:id:${trimmedOrgId}`);
  }
  return scopes.join(" ");
}

export function getAppOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function getZitadelEnv() {
  const issuer = process.env.ZITADEL_ISSUER?.trim();
  const clientId = process.env.ZITADEL_CLIENT_ID?.trim();
  const clientSecret = process.env.ZITADEL_CLIENT_SECRET?.trim();
  if (!issuer || !clientId || !clientSecret) {
    throw new Error(
      "ZITADEL_ISSUER, ZITADEL_CLIENT_ID, and ZITADEL_CLIENT_SECRET must be set."
    );
  }
  return { issuer, clientId, clientSecret };
}

function isLocalHttpIssuer(issuerUrl: URL): boolean {
  return (
    issuerUrl.protocol === "http:" &&
    (issuerUrl.hostname === "localhost" || issuerUrl.hostname === "127.0.0.1")
  );
}

let cachedConfigPromise: Promise<client.Configuration> | null = null;
let cachedConfigKey = "";

export async function getOidcConfig(): Promise<client.Configuration> {
  const { issuer, clientId, clientSecret } = getZitadelEnv();
  const cacheKey = `${issuer}|${clientId}`;

  if (cachedConfigPromise && cachedConfigKey === cacheKey) {
    return cachedConfigPromise;
  }

  const issuerUrl = new URL(issuer);
  const options = isLocalHttpIssuer(issuerUrl)
    ? { execute: [client.allowInsecureRequests] }
    : undefined;

  cachedConfigKey = cacheKey;
  cachedConfigPromise = client
    .discovery(
      issuerUrl,
      clientId,
      undefined,
      client.ClientSecretBasic(clientSecret),
      options
    )
    .catch((err) => {
      cachedConfigPromise = null;
      throw err;
    });

  return cachedConfigPromise;
}

export async function buildLoginRedirect(rawCallbackUrl: string | null): Promise<{
  authorizationUrl: URL;
  sealedCookie: string;
}> {
  const config = await getOidcConfig();
  const codeVerifier = client.randomPKCECodeVerifier();
  const codeChallenge = await client.calculatePKCECodeChallenge(codeVerifier);
  const state = client.randomState();
  const nonce = client.randomNonce();
  const callbackUrl = safeCallbackUrl(rawCallbackUrl);

  const redirectUri = `${getAppOrigin()}/api/auth/callback`;
  const authorizationUrl = client.buildAuthorizationUrl(config, {
    redirect_uri: redirectUri,
    scope: buildOidcScopes(process.env.ZITADEL_ORG_ID),
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
    nonce,
  });

  const sealedCookie = sealOidcTransaction({
    state,
    nonce,
    codeVerifier,
    callbackUrl,
    createdAt: Date.now(),
  });

  return { authorizationUrl, sealedCookie };
}

export async function completeLoginCallback(
  callbackRequestUrl: URL,
  sealedCookie: string | undefined
): Promise<{
  identity: ResolvedZitadelIdentity;
  idToken: string | null;
  callbackUrl: string;
} | null> {
  const tx = unsealOidcTransaction(sealedCookie);
  if (!tx) return null;

  const config = await getOidcConfig();
  // Ensure the callback URL sent to openid-client uses the configured external origin
  // (behind Traefik/Cloudflare, req.url may carry an internal container hostname).
  const expectedCallbackUrl = new URL(`${getAppOrigin()}/api/auth/callback`);
  expectedCallbackUrl.search = callbackRequestUrl.search;

  const tokens = await client.authorizationCodeGrant(config, expectedCallbackUrl, {
    pkceCodeVerifier: tx.codeVerifier,
    expectedState: tx.state,
    expectedNonce: tx.nonce,
    idTokenExpected: true,
  });

  const claims = tokens.claims();
  if (!claims) return null;

  const identity = resolveZitadelIdentity(claims as Record<string, unknown>);
  return {
    identity,
    idToken: tokens.id_token ?? null,
    callbackUrl: tx.callbackUrl,
  };
}

export async function buildZitadelLogoutUrl(idToken: string | null): Promise<string> {
  const postLogoutRedirectUri = getAppOrigin();
  try {
    const config = await getOidcConfig();
    const params: Record<string, string> = {
      post_logout_redirect_uri: postLogoutRedirectUri,
    };
    if (idToken) {
      params.id_token_hint = idToken;
    }
    return client.buildEndSessionUrl(config, params).toString();
  } catch {
    return "/";
  }
}
