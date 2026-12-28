import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  hasAdminProjectGrant,
  MFA_TX_TTL_SECONDS,
  sealMfaChallenge,
  unsealMfaChallenge,
} from "./zitadel-session";

const originalEnv = {
  SESSION_SECRET: process.env.SESSION_SECRET,
  ZITADEL_ISSUER: process.env.ZITADEL_ISSUER,
  ZITADEL_LOGIN_PAT: process.env.ZITADEL_LOGIN_PAT,
  ZITADEL_ORG_ID: process.env.ZITADEL_ORG_ID,
  ZITADEL_PROJECT_ID: process.env.ZITADEL_PROJECT_ID,
};

afterEach(() => {
  for (const [k, v] of Object.entries(originalEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

test("sealMfaChallenge round-trips valid payload and rejects tampering or expiry", () => {
  process.env.SESSION_SECRET = "unit-test-secret-key-at-least-32-chars";
  const payload = {
    sessionId: "sess-123",
    sessionToken: "tok-abc",
    userId: "user-456",
    callbackUrl: "/admin",
    createdAt: Date.now(),
  };

  const sealed = sealMfaChallenge(payload);
  assert.deepEqual(unsealMfaChallenge(sealed), payload);

  // Tamper one character at the end (ciphertext/tag)
  const flipped = sealed.slice(0, -1) + (sealed.endsWith("A") ? "B" : "A");
  assert.equal(unsealMfaChallenge(flipped), null);

  // Expired payload
  const expired = sealMfaChallenge({
    ...payload,
    createdAt: Date.now() - (MFA_TX_TTL_SECONDS + 10) * 1000,
  });
  assert.equal(unsealMfaChallenge(expired), null);
});

test("hasAdminProjectGrant fails closed when ZITADEL_PROJECT_ID is unset", async () => {
  process.env.ZITADEL_ISSUER = "https://zit.example.com";
  process.env.ZITADEL_LOGIN_PAT = "pat-test";
  process.env.ZITADEL_ORG_ID = "org-1";
  delete process.env.ZITADEL_PROJECT_ID;

  assert.equal(await hasAdminProjectGrant("user-1"), false);
});
