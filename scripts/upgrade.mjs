import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
// Disposable Linux dependency review. No source publishing or repository write access.
const app = resolve("frontend");
const manifest = JSON.parse(readFileSync(join(app, "package.json")));
const work = mkdtempSync(join(tmpdir(), "pilot-review-"));
for (const sdk of [55, 56, 57, 58]) {
  const packed = execFileSync(
    "npm",
    ["pack", "expo@~" + sdk + ".0.0", "--silent", "--ignore-scripts"],
    { cwd: work, encoding: "utf8" },
  ).trim();
  if (!/^expo-\d+\.\d+\.\d+\.tgz$/.test(packed)) throw Error("Unexpected SDK");
  const versions = JSON.parse(
    execFileSync("tar", ["-xOf", packed, "package/bundledNativeModules.json"], {
      cwd: work,
    }),
  );
  const deps = manifest.dependencies;
  deps.expo = packed.slice(5, -4);
  for (const name of [
    "react",
    "react-native",
    "react-native-safe-area-context",
    "expo-secure-store",
  ]) {
    if (!versions[name]) throw Error("Missing SDK dependency " + name);
    deps[name] = versions[name];
  }
  manifest.devDependencies["@types/react"] =
    "~" + deps.react.split(".").slice(0, 2).join(".") + ".0";
  manifest.devDependencies.typescript = sdk >= 56 ? "~6.0.3" : "~5.9.3";
  console.log("Checking SDK", deps.expo, deps.react, deps["react-native"]);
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
}
const lock = JSON.parse(readFileSync(join(work, "package-lock.json")));
for (const [key, item] of Object.entries(lock.packages)) {
  if (
    key &&
    (!item.resolved?.startsWith("https://registry.npmjs.org/") ||
      !item.integrity ||
      /[?#]/.test(item.resolved))
  )
    throw Error("Review non-registry package");
}
// Report the public package graph for review. Never emit runtime config or environment.
console.log("Manifest", JSON.stringify(manifest));
for (const kv of Object.entries(lock.packages))
  console.log("Dependency", JSON.stringify(kv));
for (const name of ["package.json", "package-lock.json"]) {
  const bytes = readFileSync(join(work, name));
  console.log("Digest", name, createHash("sha256").update(bytes).digest("hex"));
  writeFileSync(join(app, name), bytes);
}
