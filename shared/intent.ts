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
const foreignCodes = new Set(
  "AED AFN ALL AMD ANG AOA ARS AUD AWG BAM BBD BDT BGN BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLP CNY COP CRC CUC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB FJD FKP GBP GEL GHS GIP GMD GNF GTQ GYD HKD HNL HRK HTG HUF IDR ILS INR IQD IRR ISK JMD JOD JPY KES KGS KHR KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SLL SOS SRD SSP STN SVC SYP SZL THB TJS TMT TND TOP TRY TTD TWD TZS UAH UGX UYU UZS VES VND VUV WST XAF XCD XCG XDR XOF XPF XSU YER ZAR ZMW ZWG ZWL BTC ETH USDT".split(
    " ",
  ),
);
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
  if (/(?:^|\s)[−-]\s*\d|\d[a-z]\d|\d[oO]\b/.test(t)) return null;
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

  // Unknown currency codes must not silently become domestic purchases.
  // A digit and a Latin letter share a regex word boundary class (20RUB).
  const units = s.replace(/(\d)(?=[a-z])/g, "$1 ");
  const tokens = units.match(/\b[a-z]{3,4}\b/g) ?? [];
  const foreign =
    tokens.some((t) => foreignCodes.has(t.toUpperCase())) ||
    /руб|лир|\btl\b|\blari\b|\blira\b|\bfunt\b|\bfrank\b|\byen\b|\byuan\b|[£¥₽₺₹₾₿]/.test(
      units,
    );
  const usd = /dollar|usd\b|\$/.test(s),
    eur = /avro|eur\b|euro|€/.test(s);
  const domestic = /manat|манат|\bazn\b|₼/.test(units);
  const currency = !n
    ? null
    : foreign || Number(usd) + Number(eur) + Number(domestic) > 1
      ? "OTHER"
      : usd
        ? "USD"
        : eur
          ? "EUR"
          : "AZN";
  const merchant = skip ? null : identify(s);
  const names = ["ABB", "Leobank", "Unibank", "Birbank", "Kapital"] as const;
  const neg =
    /basqa|olmasin|olmadan|istisna|xaric|istemirem|except|excluding|without|кроме|\bcix(?:art)?\b/.test(
      s,
    ) || names.some((b) => new RegExp("\\b" + fold(b) + "-?siz\\b").test(s));
  const banks = names.filter((b) =>
    new RegExp("\\b" + fold(b) + "(?:dan|den|siz|ni|i)?\\b").test(s),
  );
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
