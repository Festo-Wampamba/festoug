import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import proxy from "../proxy";

test("HTML gets a fresh script nonce and cannot reuse a supplied nonce", async () => {
  const nonces = new Set<string>();
  for (const path of ["/", "/", "/auth/signin", "/portfolio"]) {
    const response = await proxy(new NextRequest("https://example.org" + path, {
      headers: { "x-nonce": "untrusted" },
    }));
    const nonce = response.headers.get("x-middleware-request-x-nonce");
    assert.ok(nonce && nonce !== "untrusted");
    const policy = response.headers.get("content-security-policy");
    assert.ok(policy?.includes(`'nonce-${nonce}'`));
    assert.equal(response.headers.get("x-middleware-request-content-security-policy"), policy);
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.match(response.headers.get("cache-control") ?? "", /no-transform/);
    nonces.add(nonce);
  }
  assert.equal(nonces.size, 4);
});

test("anonymous dashboard and admin requests still redirect to login", async () => {
  for (const path of ["/dashboard", "/admin", "/trial/onboarding"]) {
    const response = await proxy(new NextRequest("https://example.org" + path));
    assert.equal(new URL(response.headers.get("location")!).pathname, "/auth/signin");
  }
});
