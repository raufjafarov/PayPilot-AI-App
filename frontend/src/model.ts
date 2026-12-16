import { z } from "zod";
import { products, merchants } from "../../shared/directory.ts";
import {
  channel,
  day,
  money,
  compare,
  type Rule,
  type Card,
} from "../../shared/finance.ts";
import { history } from "../../shared/planning.ts";
import { catalog } from "../../shared/catalog.ts";
import raw from "../../shared/catalog.json" with { type: "json" };
export const directory = catalog.parse(raw);
export const examples = [
  { id: "sample-a", bank: "Demo", name: "A", source: "" },
  { id: "sample-b", bank: "Demo", name: "B", source: "" },
];
const product = z.string().refine((x) => products.some((p) => p.id === x));
const decimal = z
  .string()
  .max(12)
  .regex(/^\d{0,7}([.,]\d{0,2})?$/);
export const terms = z.strictObject({
  rate: decimal,
  cap: decimal,
  overall: decimal,
  fee: decimal,
  confirmed: z.boolean(),
});
export const blank = {
  rate: "",
  cap: "",
  overall: "",
  fee: "",
  confirmed: false,
};
export const book = z
  .strictObject({
    version: z.literal(1),
    en: z.boolean(),
    cards: z
      .array(product)
      .max(6)
      .refine((a) => new Set(a).size === a.length),
    usual: product.nullable(),
    favorites: z.array(z.enum(merchants)).max(30),
    entries: history,
    budget: decimal,
    reserve: decimal,
    payday: z.union([day, z.literal("")]),
    period: z.string().regex(/^\d{4}-\d{2}$/),
    terms: z.record(
      z
        .string()
        .max(100)
        .regex(/^[a-z-]+:\d{1,2}:(pos|online)$/),
      terms,
    ),
    slots: z.number().int().min(1).max(4),
  })
  .refine((b) => !b.usual || b.cards.includes(b.usual));
export type Book = z.infer<typeof book>;
export type Terms = z.infer<typeof terms>;
export type Channel = z.infer<typeof channel>;
export function key(id: string, m: string, ch: Channel) {
  return [id, merchants.findIndex((x) => x === m), ch].join(":");
}
export function initial(date: string, demo = false, en = false): Book {
  const cards = demo ? examples.map((x) => x.id) : [];
  return {
    version: 1,
    en,
    cards,
    usual: cards[0] ?? null,
    favorites: [],
    entries: [],
    budget: "",
    reserve: "",
    payday: "",
    period: date.slice(0, 7),
    slots: 2,
    terms: demo
      ? Object.fromEntries(
          cards.map((id, i) => [
            key(id, "Bravo", "pos"),
            {
              rate: i ? "2" : "5",
              cap: i ? "5" : "0,50",
              overall: "5",
              fee: "0",
              confirmed: true,
            },
          ]),
        )
      : {},
  };
}
export function quote(
  b: Book,
  merchant: string,
  amount: number,
  date: string,
  ch: Channel,
  demo: boolean,
  exclude: string | null,
) {
  const cards: Card[] = b.cards
    .filter(
      (id) =>
        !exclude ||
        products.find((x) => x.id === id)?.bank !==
          (exclude === "Kapital" ? "Birbank" : exclude),
    )
    .map((product) => {
      const info =
        b.period === date.slice(0, 7)
          ? (b.terms[key(product, merchant, ch)] ?? blank)
          : blank;
      const bps = money(info.rate, true),
        fee = money(info.fee, true);
      const official = directory.rules.filter(
        (r) =>
          r.product === product &&
          r.merchant === merchant &&
          (!r.channel || r.channel === ch),
      );
      let rules: Rule[] = official;
      if (info.rate || demo)
        rules =
          bps !== null && bps <= 10000 && fee !== null
            ? [
                {
                  version: 1,
                  product,
                  merchant,
                  channel: ch,
                  from: date,
                  through: date,
                  reviewed: date,
                  reviewer: demo ? "example" : "user",
                  mcc: null,
                  category: "manual",
                  minimum: 0,
                  excluded: [],
                  source: demo ? "example" : "manual",
                  status: demo ? "synthetic" : "personal",
                  eligibility: "confirmed",
                  bps,
                  fee,
                  reward: "cash",
                  rounding: "nearest",
                  stack: "exclusive",
                  categoryCeiling: null,
                  overallCeiling: null,
                },
              ]
            : [];
      return {
        product,
        eligible: info.confirmed ? true : null,
        active: info.confirmed ? true : null,
        overallLeft: money(info.overall, true),
        categoryLeft: money(info.cap, true),
        rules,
      };
    });
  if (!cards.length) return null;
  return compare({
    purchase: {
      version: 1,
      merchant,
      amount,
      date,
      channel: ch,
      mcc: null,
      currency: "AZN",
    },
    cards,
    usual: b.usual,
  });
}
export interface Vault {
  getItem: (k: string) => Promise<string | null>;
  setItem: (k: string, v: string) => Promise<void>;
  removeItem: (k: string) => Promise<void>;
}
export function namespace(id: string | null) {
  return "pilot.v1." + (id ?? "guest");
}
export async function readBook(vault: Vault, id: string | null, date: string) {
  const raw = await vault.getItem(namespace(id));
  const b = raw ? book.parse(JSON.parse(raw)) : initial(date);
  return b.period === date.slice(0, 7)
    ? b
    : {
        ...b,
        period: date.slice(0, 7),
        budget: "",
        payday: "",
        reserve: "",
        terms: {},
      };
}
