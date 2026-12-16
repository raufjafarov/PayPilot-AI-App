import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { publicConfig } from "./env.mjs";
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const keep = [
  "PATH",
  "SYSTEMROOT",
  "WINDIR",
  "USERPROFILE",
  "HOME",
  "TEMP",
  "TMP",
  "APPDATA",
  "LOCALAPPDATA",
  "COMSPEC",
  "PATHEXT",
  "LANG",
  "JAVA_HOME",
  "ANDROID_HOME",
  "ANDROID_SDK_ROOT",
  "TERM",
  "CI",
];
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => keep.includes(k.toUpperCase())),
);
Object.assign(env, publicConfig(), {
  EXPO_NO_DOTENV: "1",
  EXPO_NO_TELEMETRY: "1",
  EXPO_OFFLINE: "1",
});
const args = process.argv.slice(2);
if (args.length && !["start", "export", "config"].includes(args[0]))
  throw Error("UNSUPPORTED_COMMAND");
const result = spawnSync(
  process.execPath,
  [
    "node_modules/expo/bin/cli",
    ...(args.length ? args : ["start", "--offline", "--localhost"]),
  ],
  { env, cwd: "frontend", stdio: "inherit" },
);
process.exitCode = result.status ?? 1;
