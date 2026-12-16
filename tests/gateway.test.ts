import test from "node:test";
import assert from "node:assert/strict";
import { parse } from "../shared/intent.ts";
import { provider, suggest, type Transport } from "../backend/src/gateway.ts";
import { server } from "../backend/src/server.ts";
const text = "Bravo 20 manat";
const env = {
  AI_MODEL: "fixture",
  CLOUDFLARE_ACCOUNT_ID: "0".repeat(32),
  CLOUDFLARE_API_TOKEN: "mock",
  GEMINI_API_KEY: "mock",
  GROQ_API_KEY: "mock",
  LOCAL_MODEL_BASE_URL: "http://127.0.0.1:11434",
};
const response = JSON.stringify(parse(text));
for (const name of ["gemini", "groq", "cloudflare", "ollama"])
  test(name + " mock", async () => {
    const io: Transport = {
      gemini: async () => response,
      post: async (url, options) => {
        assert.equal(options?.redirect, "error");
        assert.ok(options.signal);
        const local = String(url).includes("127.0.0.1");
        assert.equal(local, name === "ollama");
        return Response.json(
          local
            ? { message: { content: response } }
            : { choices: [{ message: { content: response } }] },
        );
      },
    };
    assert.equal(
      (await suggest(text, { ...env, AI_PROVIDER: name }, io)).source,
      name,
    );
    assert.throws(() => provider({ AI_PROVIDER: name, AI_MODEL: "fixture" }));
  });
test("strict gateway fails closed", async () => {
  const config = { ...env, AI_PROVIDER: "gemini" };
  const io = {
    gemini: async () =>
      JSON.stringify({ ...parse(text), execute_payment: true }),
    post: fetch,
  };
  await assert.rejects(suggest(text, config, io));
  assert.equal((await suggest("dayan", config, io)).source, "local");
  assert.equal((await suggest(text, {}, io)).source, "local");
  assert.equal(
    (
      await suggest(text, config, {
        ...io,
        gemini: async () => JSON.stringify(parse("Araz 999")),
      })
    ).source,
    "local",
  );
  assert.throws(() =>
    provider({
      ...env,
      AI_PROVIDER: "ollama",
      LOCAL_MODEL_BASE_URL: "https://example.com",
    }),
  );
});
test("HTTP auth, limits, validation and redaction", async () => {
  const api = server(async (t) => (t === "valid" ? "owner" : null), {});
  await new Promise<void>((resolve) => api.listen(0, "127.0.0.1", resolve));
  try {
    const address = api.address();
    if (!address || typeof address === "string") throw Error();
    const post = (
      body: object,
      token = "valid",
      extra = {},
      route = "intent",
    ) =>
      fetch("http://127.0.0.1:" + address.port + "/v1/" + route, {
        method: "POST",
        body: JSON.stringify(body),
        headers: {
          authorization: "Bearer " + token,
          "content-type": "application/json",
          ...extra,
        },
      });
    const payload = { text, consent: true };
    assert.equal((await post(payload, "expired")).status, 401);
    assert.equal(
      (await post(payload, "valid", { origin: "https://example.org" })).status,
      403,
    );
    assert.equal((await post(payload, "valid", {}, "payment")).status, 404);
    assert.equal((await post({ text })).status, 400);
    assert.equal(
      (await post({ ...payload, text: "x".repeat(5000) })).status,
      413,
    );
    assert.equal((await post({ ...payload, owner: "other" })).status, 400);
    for (let i = 0; i < 7; i++) assert.equal((await post(payload)).status, 200);
    assert.equal((await post(payload)).status, 429);
  } finally {
    api.close();
  }
});
