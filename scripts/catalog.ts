import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { userInfo } from "node:os";
import { baku } from "../shared/finance.ts";
import { catalog, official, update } from "../shared/catalog.ts";
const path = "shared/catalog.json";
try {
  const [command, draft] = process.argv.slice(2);
  const reviewer = userInfo().username;
  const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
  if (command === "validate") catalog.parse(read(path));
  else if (command === "review") {
    const r = official.parse(read(draft));
    if (r.status !== "draft") throw Error();
    console.log(
      r.product,
      r.merchant,
      r.bps,
      r.from,
      r.through,
      r.eligibility,
      new URL(r.source).hostname,
    );
  } else {
    const allowed = String(readFileSync(".reviewers.local", "utf8")).split(
      /\r?\n/,
    );
    if (
      !allowed.includes(reviewer) ||
      !["publish", "rollback"].includes(command)
    )
      throw Error();
    const db = update(
      read(path),
      command === "publish" ? read(draft) : null,
      reviewer,
      baku(),
    );
    writeFileSync(path + ".tmp", JSON.stringify(db, null, 2) + "\n", {
      flag: "wx",
    });
    renameSync(path + ".tmp", path);
  }
  console.log("OK", command);
} catch {
  console.error("CATALOG_REJECTED");
  process.exitCode = 1;
}
