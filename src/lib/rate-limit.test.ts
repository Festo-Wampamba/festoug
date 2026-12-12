import { test } from "node:test";
import assert from "node:assert/strict";
import { getClientIp } from "./rate-limit";

test("getClientIp reads x-real-ip by default and falls back to x-forwarded-for", () => {
  delete process.env.CLIENT_IP_HEADER;
  assert.equal(getClientIp(new Headers({ "x-real-ip": "203.0.113.10" })), "203.0.113.10");
  assert.equal(
    getClientIp(new Headers({ "x-forwarded-for": "198.51.100.4, 10.0.0.1" })),
    "198.51.100.4"
  );
  assert.equal(getClientIp(new Headers({ "x-real-ip": "not-an-ip" })), "unknown");
});

test("getClientIp honors CLIENT_IP_HEADER=cf-connecting-ip without trusting x-forwarded-for", () => {
  process.env.CLIENT_IP_HEADER = "cf-connecting-ip";
  try {
    assert.equal(
      getClientIp(
        new Headers({
          "cf-connecting-ip": "203.0.113.42",
          "x-real-ip": "172.70.1.1",
          "x-forwarded-for": "198.51.100.9",
        })
      ),
      "203.0.113.42"
    );
    assert.equal(
      getClientIp(new Headers({ "x-forwarded-for": "198.51.100.9" })),
      "unknown"
    );
  } finally {
    delete process.env.CLIENT_IP_HEADER;
  }
});
