import { test } from "node:test";
import assert from "node:assert/strict";

import { DEFAULT_PROOF_ID, PROOFS, TOOLS, getProofsForTool } from "./skills";

test("every tool is backed by at least one proof", () => {
  const unbacked = TOOLS.filter((tool) => getProofsForTool(tool.id).length === 0).map((tool) => tool.id);
  assert.deepEqual(unbacked, []);
});

test("every proof references only known tools", () => {
  const known = new Set<string>(TOOLS.map((tool) => tool.id));
  const unknown = PROOFS.flatMap((proof) => proof.tools.filter((id) => !known.has(id)));
  assert.deepEqual(unknown, []);
});

test("proof ids are unique", () => {
  const ids = PROOFS.map((proof) => proof.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("the default trace points at an existing proof", () => {
  assert.ok(PROOFS.some((proof) => proof.id === DEFAULT_PROOF_ID));
});
