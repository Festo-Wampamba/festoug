import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildOidcScopes,
  hasMfaInAmr,
  resolveZitadelIdentity,
  safeCallbackUrl,
  sealOidcTransaction,
  unsealOidcTransaction,
} from "./oidc";

test("buildOidcScopes scopes login to ZITADEL_ORG_ID when provided", () => {
  assert.equal(buildOidcScopes(undefined), "openid profile email");
  assert.equal(buildOidcScopes("  "), "openid profile email");
  assert.equal(
    buildOidcScopes("402238591410896900"),
    "openid profile email urn:zitadel:iam:org:id:402238591410896900"
  );
});

test("safeCallbackUrl allows relative paths and blocks open redirects", () => {
  assert.equal(safeCallbackUrl("/dashboard/settings"), "/dashboard/settings");
  assert.equal(safeCallbackUrl("/admin?tab=orders"), "/admin?tab=orders");
  assert.equal(safeCallbackUrl(null), "/dashboard");
  assert.equal(safeCallbackUrl("https://evil.com"), "/dashboard");
  assert.equal(safeCallbackUrl("//evil.com/phish"), "/dashboard");
  assert.equal(safeCallbackUrl("/\\evil.com"), "/dashboard");
});

test("resolveZitadelIdentity rejects unverified emails", () => {
  const result = resolveZitadelIdentity({
    sub: "123456",
    email: "user@example.com",
    email_verified: false,
    name: "Test User",
  });
  assert.deepEqual(result, { ok: false, reason: "unverified_email" });
});

test("resolveZitadelIdentity grants ADMIN only when admin role AND MFA amr are present", () => {
  const withMfa = resolveZitadelIdentity({
    sub: "402238591410",
    email: "Festo.Admin@Example.com",
    email_verified: true,
    name: "Festo Admin",
    "urn:zitadel:iam:org:project:roles": { admin: { "123": "lupora.localhost" } },
    amr: ["pwd", "otp", "mfa"],
  });
  assert.equal(withMfa.ok, true);
  if (withMfa.ok) {
    assert.equal(withMfa.role, "ADMIN");
    assert.equal(withMfa.email, "festo.admin@example.com");
    assert.equal(withMfa.hasMfa, true);
  }

  // Same admin role, but signed in via password/social only (no MFA in amr) → demoted to CUSTOMER
  const withoutMfa = resolveZitadelIdentity({
    sub: "402238591410",
    email: "festo.admin@example.com",
    email_verified: true,
    name: "Festo Admin",
    "urn:zitadel:iam:org:project:roles": { admin: { "123": "lupora.localhost" } },
    amr: ["pwd"],
  });
  assert.equal(withoutMfa.ok, true);
  if (withoutMfa.ok) {
    assert.equal(withoutMfa.role, "CUSTOMER");
    assert.equal(withoutMfa.hasMfa, false);
  }
});

test("hasMfaInAmr detects TOTP, passkey, and hardware key markers", () => {
  assert.equal(hasMfaInAmr(["pwd", "otp"]), true);
  assert.equal(hasMfaInAmr(["passkey", "user"]), true);
  assert.equal(hasMfaInAmr(["pwd"]), false);
  assert.equal(hasMfaInAmr(undefined), false);
});

test("seals and unseals OIDC transaction payloads and rejects tampering", () => {
  process.env.SESSION_SECRET = "unit-test-secret-key-at-least-32-chars";
  const tx = {
    state: "state-abc",
    nonce: "nonce-xyz",
    codeVerifier: "verifier-1234567890",
    callbackUrl: "/dashboard",
    createdAt: Date.now(),
  };

  const sealed = sealOidcTransaction(tx);
  assert.deepEqual(unsealOidcTransaction(sealed), tx);

  // Flip a character in the sealed token → must fail GCM authentication
  const tampered = sealed.slice(0, -1) + (sealed.endsWith("A") ? "B" : "A");
  assert.equal(unsealOidcTransaction(tampered), null);
});
