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

test("only public guest reads opt in to standalone compression", async () => {
  const previous = process.env.FESTO_ORIGIN_COMPRESSION;
  process.env.FESTO_ORIGIN_COMPRESSION = "1";
  try {
    const { getSessionCookieName } = await import("./session");
    for (const [path, method, cookie, eligible] of [
      ["/", "GET", "", true],
      ["/portfolio/campushomes", "GET", "", true],
      ["/services", "GET", "theme=dark", true],
      ["/resume", "GET", getSessionCookieName() + "=test", false],
      ["/auth/signin", "GET", "", false],
      ["/blog", "POST", "", false],
    ] as const) {
      const response = await proxy(new NextRequest("https://example.org" + path, { method, headers: { cookie } }));
      assert.equal(response.headers.has("X-Origin-Compression"), eligible);
      assert.match(response.headers.get("cache-control") ?? "", /private, no-store/);
    }
  } finally {
    if (previous === undefined) delete process.env.FESTO_ORIGIN_COMPRESSION;
    else process.env.FESTO_ORIGIN_COMPRESSION = previous;
  }
});
