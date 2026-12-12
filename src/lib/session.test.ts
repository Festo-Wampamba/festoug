import { test } from "node:test";
import assert from "node:assert/strict";
import { generateSessionToken, hashSessionToken } from "./session";

test("generates distinct 256-bit base64url session tokens", () => {
  const a = generateSessionToken();
  const b = generateSessionToken();
  assert.notEqual(a, b);
  assert.equal(a.length, 43);
  assert.match(a, /^[A-Za-z0-9_-]+$/);
});

test("hashes session tokens deterministically with SHA-256 hex", () => {
  const token = "example-session-token-1234567890";
  const h1 = hashSessionToken(token);
  const h2 = hashSessionToken(token);
  assert.equal(h1, h2);
  assert.equal(h1.length, 64);
  assert.notEqual(h1, token);
});
