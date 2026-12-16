import { resolver } from "./resolver.mjs";
import { build } from "esbuild";
import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { publicConfig } from "./env.mjs";
const cfg = publicConfig(process.argv.includes("--guest"));
mkdirSync("dist", { recursive: true });
const define = { "process.env.NODE_ENV": '"production"' };
for (const [k, v] of Object.entries(cfg))
  define["process.env." + k] = JSON.stringify(v);
await build({
  plugins: [resolver],
  jsx: "automatic",
  tsconfigRaw: {},
  entryPoints: ["frontend/src/web.tsx"],
  bundle: true,
  platform: "browser",
  outfile: "dist/app.js",
  minify: true,
  define,
  legalComments: "eof",
});
copyFileSync("frontend/assets/icon.png", "dist/icon.png");
copyFileSync("frontend/src/web.css", "dist/app.css");
const connect =
  [cfg.EXPO_PUBLIC_SUPABASE_URL, cfg.EXPO_PUBLIC_API_BASE_URL]
    .filter(Boolean)
    .join(" ") || "'none'";
writeFileSync(
  "dist/index.html",
  `<!doctype html><html lang="az"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; connect-src ${connect}">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>PayPilot</title>
<link rel="icon" href="./icon.png"><link rel="stylesheet" href="./app.css"></head><body><main id="root"></main><script src="./app.js"></script></body></html>`,
);
