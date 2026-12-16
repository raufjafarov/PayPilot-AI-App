import { z } from "zod";
import { day, rule } from "./finance.ts";
import { merchants, products } from "./directory.ts";
export const official = rule.refine((r) => {
  const p = products.find((p) => p.id === r.product);
  if (
    !p ||
    !r.source.startsWith("https://") ||
    !merchants.some((m) => m === r.merchant)
  )
    return false;
  const url = new URL(r.source);
  return (
    url.hostname === new URL(p.source).hostname &&
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash
  );
});
export const catalog = z.strictObject({
  version: z.literal(1),
  checked: day,
  rules: z.array(official.refine((r) => r.status === "published")),
  history: z.array(
    z.strictObject({
      date: day,
      action: z.enum(["publish", "rollback"]),
      reviewer: z.string().min(2),
      previous: z.array(official),
    }),
  ),
});
export function update(
  data: unknown,
  proposal: unknown,
  reviewer: string,
  now: string,
) {
  const db = catalog.parse(data);
  const previous = db.rules;
  const action = proposal === null ? "rollback" : "publish";
  if (action === "rollback") {
    const last = db.history.at(-1);
    if (!last || last.action !== "publish") throw Error("NO_PUBLICATION");
    db.rules = last.previous;
  } else {
    const r = official.parse(proposal);
    if (
      r.status !== "draft" ||
      reviewer === r.reviewer ||
      r.reviewed > now ||
      r.through < now
    )
      throw Error("REVIEW_REQUIRED");
    const same = (v: typeof r) =>
      v.product === r.product &&
      v.merchant === r.merchant &&
      v.channel === r.channel &&
      v.mcc === r.mcc;
    if (
      [...previous, ...db.history.flatMap((h) => h.previous)].some(
        (v) => same(v) && v.version >= r.version,
      )
    )
      throw Error("STALE_VERSION");
    db.rules = [
      ...previous.filter((v) => !same(v)),
      { ...r, reviewer, status: "published" },
    ];
  }
  db.history.push({ date: now, action, reviewer, previous });
  return catalog.parse({ ...db, checked: now });
}
