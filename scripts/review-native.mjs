import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
const app = resolve("frontend");
const work = mkdtempSync(join(tmpdir(), "expo-review-"));
const manifest = JSON.parse(readFileSync(join(app, "package.json")));
const packed = execFileSync(
  "npm",
  ["pack", "expo@~58.1.3", "--ignore-scripts", "--silent"],
  { cwd: work, encoding: "utf8" },
).trim();
if (!/^expo-58\.1\.\d+\.tgz$/.test(packed)) throw Error("Unexpected SDK");
const versions = JSON.parse(
  execFileSync("tar", ["-xOf", packed, "package/bundledNativeModules.json"], {
    cwd: work,
  }),
);
manifest.overrides["@expo/fingerprint"].minimatch = "11.0.10";
const deps = manifest.dependencies;
deps.expo = packed.slice(5, -4);
for (const name of [
  "react",
  "react-native",
  "react-native-safe-area-context",
  "expo-secure-store",
  "expo-splash-screen",
  "expo-notifications",
]) {
  if (!versions[name]) throw Error("Missing SDK package");
  deps[name] = versions[name];
}
writeFileSync(
  join(work, "package.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);
execFileSync(
  "npm",
  [
    "install",
    "--package-lock-only",
    "--ignore-scripts",
    "--no-fund",
    "--no-audit",
  ],
  { cwd: work, stdio: "inherit" },
);
const lock = JSON.parse(readFileSync(join(work, "package-lock.json")));
for (const [key, item] of Object.entries(lock.packages)) {
  if (
    key &&
    (!item.resolved?.startsWith("https://registry.npmjs.org/") ||
      !item.integrity ||
      /[?#]/.test(item.resolved))
  )
    throw Error("Review non-registry dependency");
}
console.log("Manifest", JSON.stringify(manifest));
for (const kv of Object.entries(lock.packages))
  console.log("Dependency", JSON.stringify(kv));
for (const file of ["package.json", "package-lock.json"]) {
  const bytes = readFileSync(join(work, file));
  console.log("Digest", file, createHash("sha256").update(bytes).digest("hex"));
  writeFileSync(join(app, file), bytes);
}
