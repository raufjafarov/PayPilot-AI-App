import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { existsSync, readFileSync } from "node:fs";
const docs = execFileSync("git", ["ls-files", "*.md"], { encoding: "utf8" })
  .trim()
  .split("\n");
let links = 0;
for (const file of docs) {
  for (const [, url] of readFileSync(file, "utf8").matchAll(/\]\(([^)]+)\)/g)) {
    if (/^https?:/.test(url)) new URL(url);
    else if (!existsSync(resolve(dirname(file), url.split("#")[0])))
      throw Error("BAD_LINK " + file);
    links++;
  }
}
console.log(
  docs.length,
  "files,",
  links,
  "link targets (local existence, external syntax)",
);
