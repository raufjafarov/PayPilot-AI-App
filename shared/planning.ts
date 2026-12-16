import { z } from "zod";
import { day, minor } from "./finance.ts";
export const groups = ["food", "transport", "home", "other"] as const;
export const entry = z.strictObject({
  id: z.string().regex(/^[\w-]{1,64}$/),
  date: day,
  kind: z.enum(["expense", "income", "refund"]),
  amount: minor.positive(),
  category: z.enum(groups),
  status: z.enum(["posted", "pending", "failed"]),
  reportedBonus: minor.default(0),
});
export type Entry = z.infer<typeof entry>;
export const history = z
  .array(entry)
  .max(2000)
  .refine((rows) => new Set(rows.map((r) => r.id)).size === rows.length);
function previous(month: string, n: number) {
  const d = new Date(month + "-01T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() - n);
  return d.toISOString().slice(0, 7);
}
export function plan(
  entries: Entry[],
  today: string,
  budget: number | null,
  payday: string | null,
  reserved: number,
  slots = 2,
) {
  day.parse(today);
  minor.nullable().parse(budget);
  minor.parse(reserved);
  day.nullable().parse(payday);
  z.number().int().min(1).max(groups.length).parse(slots);
  const month = today.slice(0, 7);
  const rows = history
    .parse(entries)
    .filter((e) => e.status === "posted" && e.date <= today);
  const totals = new Map<string, number>();
  const byGroup = { food: 0, transport: 0, home: 0, other: 0 };
  let income = 0,
    reportedBonus = 0;
  for (const e of rows) {
    const m = e.date.slice(0, 7);
    if (e.kind === "income") {
      if (m === month) income += e.amount;
      continue;
    }
    const signed = e.kind === "refund" ? -e.amount : e.amount;
    totals.set(m, (totals.get(m) ?? 0) + signed);
    if (m === month) {
      byGroup[e.category] += signed;
      reportedBonus += e.reportedBonus;
    }
  }
  const spent = totals.get(month) ?? 0;
  const left = budget === null ? null : budget - spent - reserved;
  const days =
    payday && payday > today
      ? (Date.parse(payday) - Date.parse(today)) / 86400000
      : 0;
  // The monthly budget cannot justify an estimate beyond its coverage.
  const end = previous(month, -1) + "-01";
  const daily =
    left !== null && days && payday! <= end
      ? Math.max(0, Math.floor(left / days))
      : null;
  const recommended = groups
    .filter((k) => byGroup[k] > 0)
    .sort((a, b) => byGroup[b] - byGroup[a])
    .slice(0, slots);
  const median = (target: string) => {
    const recent = [1, 2, 3].map((i) => totals.get(previous(target, i)));
    if (recent.some((n) => n === undefined)) return null;
    return (recent as number[]).sort((a, b) => a - b)[1];
  };
  const errors: number[] = [];
  for (const [m, value] of totals)
    if (m < month) {
      const predicted = median(m);
      if (predicted !== null) errors.push(Math.abs(value - predicted));
    }
  return {
    month,
    income,
    spent,
    left,
    daily,
    byGroup,
    recommended,
    reportedBonus,
    forecast: median(month),
    backtestCount: errors.length,
    mae: errors.length
      ? Math.round(errors.reduce((a, b) => a + b, 0) / errors.length)
      : null,
    trend: [3, 2, 1, 0].map((i) => {
      const m = previous(month, i);
      return { month: m, spent: totals.get(m) ?? null };
    }),
  };
}
