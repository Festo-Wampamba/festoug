import assert from "node:assert/strict";
import test from "node:test";
import { PublicLists } from "./public-lists";

test("concurrent public reads share work but not mutable data", async () => {
  const lists = new PublicLists();
  let calls = 0;
  const read = () => lists.read("services", async () => [{ createdAt: new Date(++calls) }]);
  const [a, b] = await Promise.all([read(), read()]);
  a[0].createdAt.setTime(12);
  assert.equal(b[0].createdAt.getTime(), 1);
  assert.equal((await read())[0].createdAt.getTime(), 1);
  assert.equal(calls, 1);
  lists.clear();
  assert.equal((await read())[0].createdAt.getTime(), 2);
});

test("old pending reads cannot overwrite a save and failures can retry", async () => {
  const lists = new PublicLists();
  const pending = Promise.withResolvers<number>();
  const old = lists.read("work", () => pending.promise);
  lists.clear();
  await assert.rejects(lists.read("work", async () => { throw new Error("offline"); }));
  assert.equal(await lists.read("work", async () => 2), 2);
  pending.resolve(1);
  assert.equal(await old, 1);
  assert.equal(await lists.read("work", async () => 3), 2);
});
