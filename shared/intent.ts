import { z } from "zod";
import { channel, minor, money } from "./finance.ts";
import { merchants, identify, fold } from "./directory.ts";
export const intent = z.strictObject({
  intent: z.enum([
    "compare_cards",
    "plan_categories",
    "cancel",
    "payment_out_of_scope",
  ]),
  merchant: z.enum(merchants).nullable(),
  amount_minor: minor.positive().nullable(),
  currency: z.enum(["AZN", "USD", "EUR", "OTHER"]).nullable(),
  exclude_bank: z
    .enum(["ABB", "Leobank", "Unibank", "Birbank", "Kapital"])
    .nullable(),
  channel: channel.nullable(),
  needs_clarification: z.boolean(),
  execute_payment: z.literal(false),
});
export type Intent = z.infer<typeof intent>;
const words = new Map(
  [
    "sifir",
    "bir",
    "iki",
    "uc",
    "dord",
    "bes",
    "alti",
    "yeddi",
    "sekkiz",
    "doqquz",
  ].map((w, i) => [w, i]),
);
for (const [i, k] of [
  "on",
  "iyirmi",
  "otuz",
  "qirx",
  "elli",
  "altmis",
  "yetmis",
  "seksen",
  "doxsan",
].entries())
  words.set(k, (i + 1) * 10);
function numberWords(s: string) {
  let sum = 0,
    part = 0,
    active = false,
    last = Infinity;
  const out: string[] = [];
  for (const token of [...s.split(/\s+/), ""]) {
    const value = words.get(token);
    if (token === "min") {
      sum += (part || 1) * 1000;
      part = 0;
      last = Infinity;
    } else if (token === "yuz") {
      part = (part || 1) * 100;
      last = 100;
    } else if (value !== undefined) {
      if (value >= last || last < 10) return "";
      part += value;
      last = value;
    } else {
      if (active) out.push(String(sum + part));
      out.push(token);
      part = sum = 0;
      last = Infinity;
      active = false;
      continue;
    }
    active = true;
  }
  return out.join(" ");
}
function amount(s: string) {
  const cleaned = s.split(/\b(?:yox|deyil|cem[i]|total)\b/).at(-1)!;
  const t = numberWords(cleaned.replace(/[,.](?!\d)|[?!]/g, " ").trim());
  if (/(?:^|\s)-\d|\d[a-z]\d|\d[oO]\b/.test(t)) return null;
  const values = [
    ...t.matchAll(
      /(?:^|\s)(\d+(?:[.,]\d+)?)(?:\s*(manat\w*|манат[а-я]*|azn|m|dollar\w*|usd|eur|avro|qepi\w*|rub\w*|tl|try|₼|\$|€))?(?=\s|$)/g,
    ),
  ];
  if (
    values.length === 2 &&
    values[1][2]?.startsWith("qepi") &&
    /^manat/.test(values[0][2]) &&
    /^\d+$/.test(values[0][1]) &&
    values[1][1].length <= 2
  )
    return money(values[0][1] + "." + values[1][1].padStart(2, "0"));
  if (values.length !== 1) return null;
  const [, raw, unit] = values[0];
  return unit?.startsWith("qepi")
    ? /^\d{1,2}$/.test(raw)
      ? money("0." + raw.padStart(2, "0"))
      : null
    : money(raw);
}
export function parse(text: string): Intent {
  const s = fold(z.string().max(500).parse(text));
  const cancel =
    /\b(dayan|legv|eleme|etme|etme[y]?in|gonderme|odeme|fikrimi deyisdim|cancel|stop|imtina)\b|отмена/.test(
      s,
    );
  const payment =
    /\b(ode|vur|yukle|gonder|kocur|pay|transfer|top up)\b|оплати|переведи/.test(
      s,
    );
  const category = /kateqori|categor/.test(s);
  const kind = cancel
    ? "cancel"
    : payment
      ? "payment_out_of_scope"
      : category
        ? "plan_categories"
        : "compare_cards";
  const skip = cancel || kind === "plan_categories";
  const n = skip ? null : amount(s);
  const currency = !n
    ? null
    : /dollar|\busd\b|\$/.test(s)
      ? "USD"
      : /avro|eur|€/.test(s)
        ? "EUR"
        : /rub|лир|руб|\btl\b|\btry\b|gbp|\blari\b|\bgel\b|£/.test(s)
          ? "OTHER"
          : "AZN";
  const merchant = skip ? null : identify(s);
  const neg = /basqa|olmasin|istisna|xaric|istemirem|except|кроме/.test(s);
  const banks = (
    ["ABB", "Leobank", "Unibank", "Birbank", "Kapital"] as const
  ).filter((b) => new RegExp("\\b" + fold(b) + "(?:dan|den)?\\b").test(s));
  const pos = /\bpos\b|kassa/.test(s),
    online = /onlayn|online|sayt/.test(s);
  return intent.parse({
    intent: kind,
    merchant,
    amount_minor: n,
    currency,
    exclude_bank: neg && banks.length === 1 ? banks[0] : null,
    channel: pos === online ? null : pos ? "pos" : "online",
    needs_clarification:
      kind === "compare_cards" &&
      (!merchant ||
        !n ||
        currency !== "AZN" ||
        (pos && online) ||
        (neg && banks.length !== 1)),
    execute_payment: false,
  });
}
