import { createRequire } from "node:module";
import { resolve, extname, dirname } from "node:path";
import { readFileSync, existsSync } from "node:fs";
// For restricted workspaces, resolve imports directly without enumerating parent folders.
export const resolver = {
  name: "direct-imports",
  setup(build) {
    build.onResolve({ filter: /.*/ }, ({ path, importer }) => {
      const base = importer ? dirname(importer) : process.cwd();
      const file = resolve(base, path);
      const local = !importer || path.startsWith(".");
      const result = local
        ? [
            file,
            file + ".tsx",
            file + ".ts",
            file + ".js",
            file + "/index.js",
          ].find((f) => existsSync(f) && extname(f))
        : undefined;
      const require = createRequire(
        resolve(local ? base : process.cwd(), "index.js"),
      );
      return { path: result ?? require.resolve(path), namespace: "direct" };
    });
    build.onLoad({ filter: /.*/, namespace: "direct" }, ({ path }) => {
      const ext = extname(path).slice(1);
      return {
        contents: readFileSync(path),
        loader: ["ts", "tsx", "json"].includes(ext) ? ext : "js",
      };
    });
  },
};
