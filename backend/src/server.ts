import { createServer } from "node:http";
import { z } from "zod";
import { suggest, type Transport } from "./gateway.ts";
const input = z.strictObject({
  text: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine((s) => !/(?:\d[\s-]*){12,}|cvv|password|şifrə|\botp\b/i.test(s)),
  consent: z.literal(true),
});
export function server(
  verify: (token: string) => Promise<string | null>,
  env: Record<string, string | undefined>,
  io?: Transport,
) {
  const windows = new Map<string, number>();
  let minute = -1;
  function allowed(id: string, max: number) {
    const now = Math.floor(Date.now() / 60000);
    if (now !== minute) {
      minute = now;
      windows.clear();
    }
    const n = (windows.get(id) ?? 0) + 1;
    windows.set(id, n);
    return n <= max;
  }
  return createServer(
    { requestTimeout: 10000, headersTimeout: 5000, maxHeaderSize: 8192 },
    async (req, res) => {
      const send = (status: number, data: object) => {
        res.writeHead(status, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        });
        res.end(JSON.stringify(data));
      };
      const fail = (status: number, error: string) => send(status, { error });
      if (req.headers.origin) {
        if (req.headers.origin !== "http://127.0.0.1:4173")
          return fail(403, "ORIGIN");
        res.setHeader("Access-Control-Allow-Origin", req.headers.origin);
        res.setHeader(
          "Access-Control-Allow-Headers",
          "authorization,content-type",
        );
        res.setHeader("Access-Control-Allow-Methods", "POST");
        if (req.method === "OPTIONS") {
          res.writeHead(204);
          res.end();
          return;
        }
      }
      if (req.method !== "POST" || req.url !== "/v1/intent")
        return fail(404, "ROUTE");
      if (!allowed("global", 120)) return fail(429, "LIMIT");
      if (req.headers["content-type"]?.split(";")[0] !== "application/json")
        return fail(415, "TYPE");
      const token = /^Bearer ([\w.-]{1,6000})$/.exec(
        req.headers.authorization ?? "",
      )?.[1];
      if (!token) return fail(401, "AUTH");
      try {
        const uid = await verify(token);
        if (!uid) return fail(401, "AUTH");
        if (!allowed("user:" + uid, 10)) return fail(429, "LIMIT");
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const c of req) {
          size += c.length;
          if (size > 4096) return fail(413, "SIZE");
          chunks.push(c);
        }
        let data;
        try {
          data = input.parse(JSON.parse(Buffer.concat(chunks).toString()));
        } catch {
          return fail(400, "INPUT");
        }
        send(200, await suggest(data.text, env, io));
      } catch {
        fail(503, "UNAVAILABLE");
      }
    },
  );
}
