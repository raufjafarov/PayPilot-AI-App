import { execFileSync } from "node:child_process";
const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
const base = "ae42ea73484e6891d040e9da393cbacafbaab8a5";
const secret =
  /-----BEGIN (?:\w+ )?PRIVATE KEY-----|(?:sb_secret_|sb_publishable_|gh[pousr]_|github_pat_|AIza|sk-[a-z]+-|gsk_|AKIA)[\w-]{14,}|eyJ[\w-]{16,}\.[\w-]+\.[\w-]+|https:\/\/[\w-]+\.supabase\.co\b|postgres(?:ql)?:\/\/[^/\s]+:[^/\s]+@|(?:api[_-]?key|password|access_token)\s*[:=]\s*["'][^"']{12,}["']/i;
const literalDemoLogin =
  /(?:demo|test)[^\s@]*@(?!example\.invalid\b)[\w.-]+\.[a-z]{2,}|(?:password|passcode)\s*[:=]\s*[^\s]*\d{4,}/i;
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
    if (scanned.has(sha) && f !== ".env.example") continue;
    scanned.add(sha);
    const data = git("cat-file", "blob", sha);
    if (
      secret.test(data) ||
      (/\.sql$/i.test(f) && literalDemoLogin.test(data) && !ref) ||
      (f === ".env.example" &&
        data
          .trim()
          .split(/\r?\n/)
          .some((l) => !/^[A-Z_]+=$/.test(l)))
    )
      throw Error("REDACTED_MATCH " + f);
  }
}
console.log("Index and new snapshots checked");
