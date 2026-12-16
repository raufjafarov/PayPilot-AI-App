import { z } from "zod";

export const minor = z.number().int().min(0).max(999999999);
export const day = z.iso
  .date()
  .refine((s) => s >= "2000-01-01" && s <= "2100-12-31");
export function baku(now = new Date()) {
  const values = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Baku",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  return ["year", "month", "day"]
    .map((t) => values.find((v) => v.type === t)?.value)
    .join("-");
}
export function money(raw: string, zero = false) {
  const m = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(raw.trim());
  if (!m) return null;
  const n = Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0"));
  return n > 0 || zero ? n : null;
}
export function azn(n: number, en = false) {
  if (!Number.isSafeInteger(n)) throw Error("INVALID_MINOR");
  const a = Math.abs(n);
  return (
    (n < 0 ? "-" : "") +
    Math.floor(a / 100) +
    (en ? "." : ",") +
    String(a % 100).padStart(2, "0") +
    " ₼"
  );
}
const id = z.string().regex(/^[a-z0-9-]{1,50}$/);
export const channel = z.enum(["online", "pos"]);
export const rule = z
  .strictObject({
    version: z.number().int().positive(),
    product: id,
    merchant: z.string().min(1).max(80),
    mcc: z
      .string()
      .regex(/^\d{4}$/)
      .nullable(),
    channel: channel.nullable(),
    category: id,
    minimum: minor,
    excluded: z.array(z.string().max(80)).max(100),
    from: day,
    through: day,
    reviewed: day,
    reviewer: z.string().trim().min(2).max(60),
    source: z.union([
      z.literal("manual"),
      z.literal("example"),
      z.url({ protocol: /^https$/ }),
    ]),
    status: z.enum(["draft", "published", "personal", "synthetic"]),
    eligibility: z.string().trim().min(1).max(400),
    bps: minor.max(10000),
    fee: minor,
    reward: z.enum(["cash", "points"]),
    rounding: z.enum(["down", "nearest"]),
    stack: z.literal("exclusive"),
    categoryCeiling: minor.nullable(),
    overallCeiling: minor.nullable(),
  })
  .refine(
    (r) =>
      r.from <= r.through &&
      r.reviewed <= r.through &&
      (r.status === "personal"
        ? r.source === "manual"
        : r.status === "synthetic"
          ? r.source === "example"
          : r.source.startsWith("https://")),
  );
export type Rule = z.infer<typeof rule>;
export const purchase = z.strictObject({
  version: z.literal(1),
  date: day,
  merchant: z.string().min(1).max(80).nullable(),
  amount: minor.positive(),
  currency: z.string().regex(/^[A-Z]{3}$/),
  mcc: z
    .string()
    .regex(/^\d{4}$/)
    .nullable(),
  channel: channel.nullable(),
});
export type Purchase = z.infer<typeof purchase>;
export const card = z.strictObject({
  product: id,
  eligible: z.boolean().nullable(),
  active: z.boolean().nullable(),
  categoryLeft: minor.nullable(),
  overallLeft: minor.nullable(),
  rules: z.array(rule).max(50),
});
export type Card = z.infer<typeof card>;
const request = z
  .strictObject({
    purchase,
    cards: z.array(card).min(1).max(12),
    usual: id.nullable(),
  })
  .refine(
    (x) => new Set(x.cards.map((c) => c.product)).size === x.cards.length,
  );
export type Request = z.infer<typeof request>;
function score(p: Purchase, c: Card) {
  const fail = (reason: string, conditional = true) => ({
    product: c.product,
    reason,
    conditional,
    net: null,
    trace: null,
  });
  if (!p.merchant) return fail("merchant");
  if (p.currency !== "AZN") return fail("currency");
  if (c.eligible === false || c.active === false)
    return fail("ineligible", false);
  const matching = c.rules.filter(
    (r) =>
      r.status !== "draft" &&
      r.product === c.product &&
      r.merchant === p.merchant,
  );
  if (!matching.length) return fail("unknown");
  const current = matching.filter(
    (r) => r.from <= p.date && p.date <= r.through && r.reviewed <= p.date,
  );
  if (!current.length) return fail("date");
  const candidates = current.filter(
    (r) =>
      !r.excluded.includes(p.merchant!) &&
      p.amount >= r.minimum &&
      (!r.channel || !p.channel || r.channel === p.channel) &&
      (!r.mcc || !p.mcc || r.mcc === p.mcc),
  );
  if (!candidates.length) return fail("conditions", false);
  // Do not combine campaigns or guess priority for overlapping rules.
  if (candidates.length > 1) return fail("overlap");
  const r = candidates[0];
  if (
    (r.channel && !p.channel) ||
    (r.mcc && !p.mcc) ||
    !c.active ||
    !c.eligible
  )
    return fail("eligibility");
  if (r.reward !== "cash") return fail("points");
  if (c.categoryLeft === null || c.overallLeft === null) return fail("cap");
  // Bounded product < 10^13. Caps are absolute remaining amounts, never debited by quotes.
  const raw = Math.floor(
    (p.amount * r.bps + (r.rounding === "nearest" ? 5000 : 0)) / 10000,
  );
  const gross = Math.min(
    raw,
    c.categoryLeft,
    c.overallLeft,
    r.categoryCeiling ?? raw,
    r.overallCeiling ?? raw,
  );
  return {
    product: c.product,
    reason: gross < raw ? "capped" : "rate",
    conditional: false,
    net: gross - r.fee,
    trace: { raw, gross, rule: r },
  };
}
export function compare(input: Request) {
  const { purchase: p, cards, usual } = request.parse(input);
  const rows = cards
    .map((c) => score(p, c))
    .sort(
      (a, b) =>
        (b.net ?? -Infinity) - (a.net ?? -Infinity) ||
        (a.product < b.product ? -1 : 1),
    );
  const known = rows.filter((r) => r.net !== null);
  const conditional = rows.some((r) => r.conditional);
  const best = conditional || known.length < 2 ? null : known[0];
  const ties = best
    ? known.filter((r) => r.net === best.net).map((r) => r.product)
    : [];
  const base = known.find((r) => r.product === usual);
  return {
    version: 1,
    kind: "predicted" as const,
    rows,
    conditional,
    ties,
    winner: ties.length === 1 ? ties[0] : null,
    difference: base && best ? best.net! - base.net! : null,
  };
}
