import { execFileSync } from "node:child_process";
import { invalidFixture } from "./scan-policy.ts";
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
const base = "ae42ea73484e6891d040e9da393cbacafbaab8a5";
const secret =
  /-----BEGIN (?:\w+ )?PRIVATE KEY-----|(?:sb_secret_|sb_publishable_|gh[pousr]_|github_pat_|AIza|sk-[a-z]+-|gsk_|AKIA)[\w-]{14,}|eyJ[\w-]{16,}\.[\w-]+\.[\w-]+|https:\/\/[\w-]+\.supabase\.co\b|postgres(?:ql)?:\/\/[^/\s]+:[^/\s]+@|(?:api[_-]?key|password|access_token)\s*[:=]\s*["'][^"']{12,}["']/i;
// The old login fixture was already public in the baseline. Check every
// later snapshot and the index for any reintroduction, even after a rename.
const beforeRemoval = new Set(
  git("rev-list", base + "..be5d813aa611a7ea5ef135428805fb18005266d1")
    .trim()
    .split("\n"),
);
const oldSeed = git(
  "rev-parse",
  base + ":backend/supabase/migrations/002_seed_demo_data.sql",
).trim();
const scanned = new Set();
for (const ref of [
  "",
  ...git("rev-list", base + "..HEAD")
    .trim()
    .split("\n")
    .filter(Boolean),
]) {
  const files = git(...(ref ? ["ls-tree", "-r", ref] : ["ls-files", "--stage"]))
    .trim()
    .split("\n");
  for (const entry of files) {
    const [meta, f] = entry.split("\t");
    const sha = meta.split(" ")[ref ? 2 : 1];
    if (
      f !== ".env.example" &&
      /(^|\/)(\.env.*|\.mcp.*|.*credentials.*|PayPilot-(Context|Codex-Prompt).*|.*\.(pem|key|log|p12))$/i.test(
        f,
      )
    )
      throw Error("PRIVATE_FILE " + f);
    if (/\.(png|pptx|jpg)$/i.test(f)) continue;
    const historicalSeed =
      beforeRemoval.has(ref) &&
      sha === oldSeed &&
      f === "backend/legacy/002_seed_demo_data.sql";
    const key = [sha, f, historicalSeed].join(":");
    if (scanned.has(key)) continue;
    scanned.add(key);
    const data = git("cat-file", "blob", sha);
    if (secret.test(data) || (invalidFixture(f, data) && !historicalSeed))
      throw Error("REDACTED_MATCH " + f);
  }
}
console.log("Index and new snapshots checked");
