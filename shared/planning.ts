import { z } from "zod";
import { day, minor } from "./finance.ts";
export const groups = ["food", "transport", "home", "other"] as const;
const entryId = z.string().regex(/^[\w-]{1,64}$/);
export const entry = z
  .strictObject({
    id: entryId,
    date: day,
    kind: z.enum(["expense", "income", "refund"]),
    amount: minor.positive(),
    category: z.enum(groups),
    status: z.enum(["posted", "pending", "failed"]),
    reportedBonus: minor.default(0),
    repeatMonthly: z.literal(true).optional(),
    covers: entryId.optional(),
  })
  .refine(
    (e) =>
      e.reportedBonus <= e.amount &&
      (e.kind === "expense" || !e.reportedBonus) &&
      (!(e.repeatMonthly || e.covers) ||
        (e.kind === "expense" &&
          e.status === "posted" &&
          !(e.repeatMonthly && e.covers))),
  );
export type Entry = z.infer<typeof entry>;
export const history = z
  .array(entry)
  .max(2000)
  .refine((rows) => {
    const byId = new Map(rows.map((e) => [e.id, e]));
    if (byId.size !== rows.length) return false;
    const covered = new Set<string>();
    for (const e of rows) {
      if (!e.covers) continue;
      const source = byId.get(e.covers);
      const month = e.date.slice(0, 7);
      const key = month + ":" + e.covers;
      if (
        !source?.repeatMonthly ||
        source.date.slice(0, 7) >= month ||
        source.amount !== e.amount ||
        source.category !== e.category ||
        covered.has(key)
      )
        return false;
      covered.add(key);
    }
    return true;
  });

// Stopping a reserve must not delete any posted expenses.
export function stopRepeat(entries: Entry[], id: string) {
  return entries.map((e) => {
    if (e.id === id) return { ...e, repeatMonthly: undefined };
    if (e.covers === id) return { ...e, covers: undefined };
    return e;
  });
}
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
  const end = previous(month, -1) + "-01";
  const lastDay = new Date(Date.parse(end) - 86400000)
    .toISOString()
    .slice(0, 10);
  const current = rows.filter((e) => e.date.startsWith(month));
  const covered = new Map(
    current.filter((e) => e.covers).map((e) => [e.covers, e.id]),
  );
  // Reserve from the next month only. A matching expense needs an explicit
  // link because two purchases of the same amount may be unrelated.
  const repeats = rows
    .filter((e) => e.repeatMonthly && e.date.slice(0, 7) < month)
    .map((e) => {
      const target = month + e.date.slice(7);
      return {
        source: e,
        due: target > lastDay ? lastDay : target,
        linked: covered.get(e.id),
      };
    })
    .sort((a, b) => a.due.localeCompare(b.due));
  const recurring = repeats.reduce(
    (sum, r) => sum + (r.linked ? 0 : r.source.amount),
    0,
  );
  const left = budget === null ? null : budget - spent - reserved - recurring;
  const days =
    payday && payday > today
      ? (Date.parse(payday) - Date.parse(today)) / 86400000
      : 0;
  // The monthly budget cannot justify an estimate beyond its coverage.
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
    repeats,
    recurring,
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
