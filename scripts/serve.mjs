import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const assets = new Map([
  ["/", "text/html"],
  ["/app.js", "text/javascript"],
  ["/app.css", "text/css"],
  ["/icon.png", "image/png"],
]);
export function serve(port = 4173) {
  const app = createServer((req, res) => {
    const type = assets.get(req.url);
    if (
      !type ||
      req.method !== "GET" ||
      req.headers.host !== "127.0.0.1:" + app.address().port
    ) {
      res.writeHead(404);
      res.end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": type,
      "X-Frame-Options": "DENY",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    res.end(
      readFileSync(req.url === "/" ? "dist/index.html" : "dist" + req.url),
    );
  });
  return app.listen(port, "127.0.0.1");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  serve().on("listening", () => console.log("PayPilot http://127.0.0.1:4173"));
