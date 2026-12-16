import test from "node:test";
import assert from "node:assert/strict";
import {
  baku,
  compare,
  money,
  azn,
  type Card,
  type Rule,
  type Purchase,
} from "../shared/finance.ts";
import { plan, type Entry } from "../shared/planning.ts";
import { parse } from "../shared/intent.ts";
import { update } from "../shared/catalog.ts";
const p: Purchase = {
  version: 1,
  merchant: "Bravo",
  date: "2026-12-16",
  amount: 8000,
  currency: "AZN",
  mcc: null,
  channel: "pos",
};
const r: Rule = {
  version: 1,
  product: "a",
  merchant: "Bravo",
  mcc: null,
  channel: "pos",
  category: "food",
  minimum: 0,
  excluded: [],
  from: "2026-12-01",
  through: "2026-12-31",
  reviewed: "2026-12-01",
  reviewer: "test",
  source: "example",
  status: "synthetic",
  eligibility: "sample",
  bps: 500,
  fee: 0,
  reward: "cash",
  rounding: "nearest",
  stack: "exclusive",
  categoryCeiling: null,
  overallCeiling: null,
};
const a: Card = {
  product: "a",
  eligible: true,
  active: true,
  categoryLeft: 50,
  overallLeft: 500,
  rules: [r],
};
const b: Card = {
  ...a,
  product: "b",
  categoryLeft: 500,
  rules: [{ ...r, product: "b", bps: 200 }],
};
function run(
  card: Partial<Card> = {},
  rule: Partial<Rule> = {},
  purchase: Partial<Purchase> = {},
) {
  return compare({
    purchase: { ...p, ...purchase },
    cards: [{ ...a, rules: [{ ...r, ...rule }], ...card }, b],
    usual: "a",
  });
}
test("80 AZN checkout and repeat without debit", () => {
  const q = run();
  assert.equal(q.winner, "b");
  assert.deepEqual(
    q.rows.map((x) => x.net),
    [160, 50],
  );
  assert.equal(q.difference, 110);
  assert.equal(run({ categoryLeft: 400 }).winner, "a");
  assert.deepEqual(run(), q);
});
// Independent vectors in minor units for 5%, 2%, 1% and 12.5% (half up vs floor).
const vectors = [
  [1, 0, 0, 0, 0, 0, 0, 0, 0],
  [4, 0, 0, 0, 0, 0, 0, 1, 0],
  [9, 0, 0, 0, 0, 0, 0, 1, 1],
  [10, 1, 0, 0, 0, 0, 0, 1, 1],
  [19, 1, 0, 0, 0, 0, 0, 2, 2],
  [20, 1, 1, 0, 0, 0, 0, 3, 2],
  [25, 1, 1, 1, 0, 0, 0, 3, 3],
  [49, 2, 2, 1, 0, 0, 0, 6, 6],
  [50, 3, 2, 1, 1, 1, 0, 6, 6],
  [75, 4, 3, 2, 1, 1, 0, 9, 9],
  [99, 5, 4, 2, 1, 1, 0, 12, 12],
  [100, 5, 5, 2, 2, 1, 1, 13, 12],
  [199, 10, 9, 4, 3, 2, 1, 25, 24],
  [8000, 400, 400, 160, 160, 80, 80, 1000, 1000],
  [
    999999999, 50000000, 49999999, 20000000, 19999999, 10000000, 9999999,
    125000000, 124999999,
  ],
];
for (const [amount, ...nets] of vectors)
  for (const [i, bps] of [500, 200, 100, 1250].entries())
    for (const rounding of ["nearest", "down"] as const) {
      test([amount, bps, rounding].join(" / "), () => {
        const q = run(
          { categoryLeft: 999999999, overallLeft: 999999999 },
          { bps, rounding },
          { amount },
        );
        assert.equal(
          q.rows.find((row) => row.product === "a")?.net,
          nets[2 * i + Number(rounding === "down")],
        );
      });
    }
const cases: [
  string,
  Partial<Card>,
  Partial<Rule>,
  Partial<Purchase>,
  string,
][] = [
  ["unknown cap", { categoryLeft: null }, {}, {}, "cap"],
  ["unknown global", { overallLeft: null }, {}, {}, "cap"],
  ["missing eligibility", { eligible: null }, {}, {}, "eligibility"],
  ["inactive", { active: false }, {}, {}, "ineligible"],
  ["unknown category", { active: null }, {}, {}, "eligibility"],
  ["expired", {}, { through: "2026-12-15" }, {}, "date"],
  ["future", {}, { from: "2026-12-17" }, {}, "date"],
  ["excluded", {}, { excluded: ["Bravo"] }, {}, "conditions"],
  ["low", {}, { minimum: 8001 }, {}, "conditions"],
  ["online only", {}, { channel: "online" }, {}, "conditions"],
  ["no channel", {}, {}, { channel: null }, "eligibility"],
  ["missing MCC", {}, { mcc: "1234" }, {}, "eligibility"],
  ["wrong MCC", {}, { mcc: "1234" }, { mcc: "7777" }, "conditions"],
  ["ambiguous", {}, {}, { merchant: null }, "merchant"],
  ["currency", {}, {}, { currency: "USD" }, "currency"],
  ["points", {}, { reward: "points" }, {}, "points"],
  ["overlap", { rules: [r, r] }, {}, {}, "overlap"],
  ["draft", { rules: [] }, {}, {}, "unknown"],
];
for (const [name, c, v, x, reason] of cases)
  test(name, () => {
    const q = run(c, v, x);
    assert.equal(q.rows.find((row) => row.product === "a")?.reason, reason);
    assert.equal(q.winner, null);
    assert.equal(q.difference, null);
  });
test("fees and ceilings", () => {
  assert.equal(run({ overallLeft: 20 }, { fee: 3 }).rows[1].net, 17);
  assert.equal(
    run({}, { categoryCeiling: 10, overallCeiling: 8, fee: 12 }).rows[1].net,
    -4,
  );
  assert.equal(run({ categoryLeft: 0 }).rows[1].net, 0);
});
test("ties and inclusive boundaries", () => {
  const q = run({ categoryLeft: 160 }, { minimum: 8000, through: p.date });
  assert.deepEqual(q.ties, ["a", "b"]);
  assert.equal(q.winner, null);
});
for (const value of [
  "0",
  "-1",
  "1.123",
  "1,000.23",
  "12e2",
  "10000000",
  "1 000",
  "",
  "+2",
  "NaN",
])
  test("invalid " + value, () => assert.equal(money(value), null));
test("locale and day rollover", () => {
  assert.equal(azn(money("80,5")!), "80,50 ₼");
  assert.equal(baku(new Date("2026-12-31T20:00Z")), "2027-01-01");
});
const row: Entry = {
  id: "a",
  kind: "expense",
  amount: 500,
  date: p.date,
  status: "posted",
  category: "home",
  reportedBonus: 0,
};
test("income, refunds, reserved and pending", () => {
  const q = plan(
    [
      row,
      { ...row, id: "b", kind: "refund", amount: 50 },
      { ...row, id: "c", kind: "income" },
      { ...row, id: "d", status: "failed" },
      { ...row, id: "e", status: "pending" },
    ],
    p.date,
    1000,
    "2026-12-18",
    150,
  );
  assert.deepEqual(
    [q.daily, q.income, q.forecast, q.recommended],
    [200, 500, null, ["home"]],
  );
  assert.throws(() => plan([row, row], p.date, null, null, 0));
  assert.throws(() => plan([{ ...row, date: "" }], p.date, 1000, null, 0));
});
test("rolling median does not see target month", () => {
  const data = [100, 500, 300, 900, 20000].map((amount, i) => ({
    ...row,
    amount,
    id: String(i),
    date: "2026-" + String(8 + i).padStart(2, "0") + "-01",
  }));
  const q = plan(data, p.date, null, null, 0);
  assert.deepEqual([q.forecast, q.mae, q.backtestCount], [500, 600, 1]);
});
test("publication and rollback are reviewed", () => {
  const db = { version: 1, checked: p.date, rules: [], history: [] };
  const draft = {
    ...r,
    product: "abb-digi",
    source: "https://abb-bank.az/",
    status: "draft",
  };
  assert.throws(() => update(db, draft, "test", p.date));
  const next = update(db, draft, "second", p.date);
  assert.equal(next.rules.length, 1);
  assert.throws(() => update(next, draft, "second", p.date));
  assert.equal(update(next, null, "second", p.date).rules.length, 0);
});
for (const [s, merchant, n] of [
  ["BRAVO 4,07 AZN", "Bravo", 407],
  ["BOLTFOOD 25 qəpik", "Bolt Food", 25],
  ["Браво 7 манат", "Bravo", 700],
  ["Araz ya Bravo 8", null, 800],
  ["KFC 2.345 manat", "KFC", null],
  ["İrşad 45 azn", "İrşad", 4500],
  ["Wolt 19 yox 12", "Wolt", 1200],
] as const)
  test("parse " + s, () => {
    const v = parse(s);
    assert.deepEqual(
      [v.merchant, v.amount_minor, v.execute_payment],
      [merchant, n, false],
    );
  });
test("negation and no transfers", () => {
  assert.equal(parse("pulu göndərmə").intent, "cancel");
  assert.equal(parse("100 AZN köçür").intent, "payment_out_of_scope");
  assert.equal(parse("Unibank olmasın Bravo 50").exclude_bank, "Unibank");
});

test("currency codes, symbols and mixed currencies require clarification", () => {
  for (const unit of [
    "CHF",
    "CAD",
    "GBP",
    "GEL",
    "JPY",
    "TRY",
    "USDT",
    "₺",
    "USD",
    "EUR",
    "AZN USD",
  ]) {
    const x = parse("Araz 20 " + unit);
    assert.equal(x.needs_clarification, true, unit);
    assert.notEqual(x.currency, "AZN", unit);
  }
  assert.equal(parse("Bravo 20AZN").currency, "AZN");
  assert.equal(parse("Bravo 20USD").currency, "USD");
});

test("attached foreign currencies and mixed units never open an AZN quote", () => {
  for (const unit of [
    "RUB",
    "rub",
    "TL",
    "TRY",
    "rub AZN",
    "AZN USD",
    "AZN €",
  ]) {
    const value = parse("Araz 20" + unit);
    assert.equal(value.currency, "OTHER", unit);
    assert.equal(value.needs_clarification, true, unit);
  }
  assert.equal(parse("Araz 20AZN").needs_clarification, false);
});

test("spaced and Unicode minus signs cannot turn into positive purchases", () => {
  for (const value of ["- 20", "−20", "− 20", "- 0,50", "- iyirmi"]) {
    assert.equal(parse("Bravo " + value + " manat").amount_minor, null, value);
  }
  assert.equal(parse("Bravo-da 20 manat").amount_minor, 2000);
});

test("bank exclusions survive natural phrasing and ambiguous ones require review", () => {
  assert.equal(
    parse("Siz Bravo 12 AZN üçün ABB seçərdiniz?").exclude_bank,
    null,
  );
  assert.equal(parse("Bravo 12 AZN Unibanksız").exclude_bank, "Unibank");
  for (const phrase of [
    "ABB olmadan",
    "ABB-siz",
    "without ABB",
    "excluding ABB",
    "ABB-ni çıx",
    "ABBni çıx",
  ]) {
    const v = parse("Bravo 12 AZN " + phrase);
    assert.equal(v.exclude_bank, "ABB", phrase);
    assert.equal(v.needs_clarification, false);
  }
  for (const phrase of ["Unibank və ABB olmadan", "without an unknown bank"]) {
    const v = parse("Bravo 12 AZN " + phrase);
    assert.equal(v.needs_clarification, true);
    assert.equal(v.exclude_bank, null);
  }
});
