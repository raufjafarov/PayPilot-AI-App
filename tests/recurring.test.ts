import assert from "node:assert/strict";
import test from "node:test";
import { history, plan, stopRepeat, type Entry } from "../shared/planning.ts";
import { book, initial, readBook } from "../frontend/src/model.ts";

const bill: Entry = {
  id: "rent",
  category: "home",
  amount: 25000,
  kind: "expense",
  status: "posted",
  date: "2028-01-31",
  repeatMonthly: true,
  reportedBonus: 0,
};
const paid: Entry = {
  ...bill,
  id: "new",
  date: "2028-02-03",
  repeatMonthly: undefined,
};
const linked = { ...paid, covers: bill.id };
const forecast = (entries: Entry[]) =>
  plan(entries, "2028-02-04", 100000, "2028-02-14", 5000);

test("a monthly reserve starts next month and clamps to the last day", () => {
  const first = plan([bill], bill.date, 100000, null, 0);
  assert.deepEqual([first.recurring, first.left], [0, 75000]);
  const feb = forecast([bill]);
  assert.equal(feb.repeats[0].due, "2028-02-29");
  assert.deepEqual(
    [feb.spent, feb.recurring, feb.left, feb.daily],
    [0, 25000, 70000, 7000],
  );
  const later = plan([bill], "2029-02-01", null, null, 0);
  assert.equal(later.repeats[0].due, "2029-02-28");
  assert.equal(later.left, null);
});

test("only an explicit matching link releases this month's reserve", () => {
  assert.equal(forecast([bill, paid]).left, 45000);
  const q = forecast([linked, bill]);
  assert.deepEqual(
    [q.recurring, q.spent, q.left, q.daily],
    [0, 25000, 70000, 7000],
  );
  assert.equal(q.repeats[0].linked, linked.id);
  assert.equal(
    plan([bill, linked], "2028-02-01", null, null, 0).recurring,
    25000,
  );
  assert.equal(
    plan([bill, linked], "2028-03-01", null, null, 0).recurring,
    25000,
  );
  assert.equal(forecast([bill]).recurring, 25000);
});

test("stopping a reserve keeps both expenses and removes stale links", () => {
  const stopped = stopRepeat([bill, linked], bill.id);
  const q = forecast(stopped);
  assert.equal(q.repeats.length, 0);
  assert.equal(q.spent, 25000);
  assert.equal(q.trend[2].spent, 25000);
  assert.equal(stopped[1].covers, undefined);
  assert.equal(bill.repeatMonthly, true);
  assert.equal(linked.covers, bill.id);
});

test("backup validation rejects duplicate, mismatched or fabricated links and impossible bonuses", () => {
  for (const rows of [
    [linked],
    [bill, linked, { ...linked, id: "twice" }],
    [bill, { ...linked, amount: 1 }],
    [bill, { ...linked, date: bill.date }],
    [bill, { ...linked, category: "food" }],
    [bill, { ...linked, repeatMonthly: true }],
    [bill, { ...linked, status: "pending" }],
    [{ ...bill, kind: "income" }],
    [{ ...bill, status: "failed" }],
    [{ ...paid, reportedBonus: paid.amount + 1 }],
    [{ ...paid, kind: "refund", reportedBonus: 10 }],
  ])
    assert.equal(history.safeParse(rows).success, false);
  assert.equal(
    history.safeParse([
      bill,
      linked,
      { ...linked, date: "2028-03-01", id: "march" },
    ]).success,
    true,
  );
});

test("older backups still parse, recurring settings survive restart and month rollover", async () => {
  const stored = {
    ...initial("2028-01-31"),
    budget: "500",
    reserve: "20",
    entries: [paid],
  };
  assert.equal(
    book.safeParse(JSON.parse(JSON.stringify(stored))).success,
    true,
  );
  const restored = await readBook(
    {
      getItem: async () => JSON.stringify({ ...stored, entries: [bill] }),
      setItem: async () => assert.fail(),
      removeItem: async () => assert.fail(),
    },
    null,
    "2028-02-01",
  );
  assert.equal(restored.budget, "");
  assert.equal(restored.reserve, "");
  assert.equal(forecast(restored.entries).recurring, 25000);
});
