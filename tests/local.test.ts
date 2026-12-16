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
