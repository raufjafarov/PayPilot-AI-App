import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  namespace,
  readBook,
  book,
  quote,
  type Vault,
} from "../frontend/src/model.ts";
import { chunked } from "../frontend/src/vault.ts";
const date = "2026-12-16";
function storage() {
  const data = new Map<string, string>();
  const v: Vault = {
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, s) => {
      data.set(k, s);
    },
    removeItem: async (k) => {
      data.delete(k);
    },
  };
  return { data, v };
}
test("restart, owner switch, deletion, rollover", async () => {
  const { v } = storage();
  const guest = { ...initial(date), budget: "120", en: true };
  await v.setItem(namespace(null), JSON.stringify(guest));
  assert.deepEqual(await readBook(v, null, date), guest);
  assert.deepEqual(await readBook(v, "account", date), initial(date));
  assert.equal((await readBook(v, null, "2027-01-01")).budget, "");
  await v.removeItem(namespace(null));
  assert.equal((await readBook(v, null, date)).en, false);
});
test("synthetic data and forged bank confirmations cannot be imported", () => {
  assert.equal(book.safeParse(initial(date, true)).success, false);
  assert.equal(
    book.safeParse({ ...initial(date), bankConfirmed: true }).success,
    false,
  );
});
test("example and invalid channel cannot cross modes", () => {
  const b = initial(date, true);
  assert.equal(
    quote(b, "Bravo", 8000, date, "pos", true, null)?.difference,
    110,
  );
  assert.equal(
    quote(b, "Bravo", 8000, date, "online", true, null)?.winner,
    null,
  );
  assert.equal(
    quote(b, "Bravo", 8000, "2027-01-01", "pos", true, null)?.winner,
    null,
  );
});
test("small secret store chunks round trip and are cleared", async () => {
  const { data, v } = storage(),
    safe = chunked(v),
    text = "ə★".repeat(4000);
  await safe.setItem("session", text);
  assert.equal(await safe.getItem("session"), text);
  assert.ok([...data.values()].every((s) => Buffer.byteLength(s) < 2048));
  await safe.setItem("session", "updated");
  assert.equal(await safe.getItem("session"), "updated");
  await safe.removeItem("session");
  assert.equal(data.size, 0);
});

for (const phase of ["write", "switch", "cleanup", "delete"] as const)
  test(
    "native restart recovers interrupted " + phase + " without orphan chunks",
    async () => {
      const { data, v } = storage();
      const key = "book";
      const original = "a".repeat(1200);
      const replacement = "b".repeat(2100);
      // Existing installations only have a slot pointer and the value chunks.
      data.set(key, "a:3");
      for (let i = 0; i < 3; i++)
        data.set(key + ".a" + i, original.slice(i * 450, i * 450 + 450));
      const interrupted = chunked({
        ...v,
        setItem: async (k, s) => {
          if (
            (phase === "write" && k === "book.b2") ||
            (phase === "switch" && k === key)
          )
            throw Error("interrupted");
          await v.setItem(k, s);
        },
        removeItem: async (k) => {
          if (k === "book.a1") throw Error("interrupted");
          await v.removeItem(k);
        },
      });
      await assert.rejects(
        phase === "delete"
          ? interrupted.removeItem(key)
          : interrupted.setItem(key, replacement),
        /interrupted/,
      );
      const restarted = chunked(v);
      assert.equal(
        await restarted.getItem(key),
        phase === "delete"
          ? null
          : phase === "cleanup"
            ? replacement
            : original,
      );
      await restarted.setItem(key, "short");
      await restarted.removeItem(key);
      assert.equal(data.size, 0);
    },
  );

test("native reads and writes are ordered by key even after a failed write", async () => {
  const { data, v } = storage();
  const safe = chunked(v);
  const results = await Promise.all([
    safe.setItem("s", "first"),
    safe.getItem("s"),
    assert.rejects(safe.setItem("s", "a".repeat(900001)), /TOO_LARGE/),
    safe.setItem("s", "second"),
    safe.getItem("s"),
    safe.removeItem("s"),
    safe.getItem("s"),
  ]);
  assert.deepEqual(
    [results[1], results[4], results[6]],
    ["first", "second", null],
  );
  assert.equal(data.size, 0);
});
