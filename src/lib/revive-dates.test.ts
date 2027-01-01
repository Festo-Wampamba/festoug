import { test } from "node:test";
import assert from "node:assert/strict";

import { reviveDates } from "./revive-dates";

const ISO = "2026-01-02T03:04:05.000Z";

test("turns an *At string into a Date", () => {
  assert.deepEqual(reviveDates({ createdAt: ISO }), { createdAt: new Date(ISO) });
});

test("revives dates inside nested arrays and objects", () => {
  assert.deepEqual(reviveDates([{ user: { updatedAt: ISO } }]), [{ user: { updatedAt: new Date(ISO) } }]);
});

test("leaves null *At fields as null", () => {
  assert.deepEqual(reviveDates({ publishedAt: null }), { publishedAt: null });
});

test("leaves other strings untouched", () => {
  assert.deepEqual(reviveDates({ title: ISO }), { title: ISO });
});

test("preserves database Dates on a cold read and matches the cached result", () => {
  const row = { publishedAt: new Date(ISO) };
  assert.equal(reviveDates(row).publishedAt, row.publishedAt);
  assert.deepEqual(reviveDates(row), reviveDates(JSON.parse(JSON.stringify(row))));
});
