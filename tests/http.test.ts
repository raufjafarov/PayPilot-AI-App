import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, verify } from "node:crypto";
import { server } from "../backend/src/server.ts";

// This issuer exists only for this process and never enters the API entry point.
test("Real HTTP intent requests with an isolated signed identity", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  const encode = (v: unknown) =>
    Buffer.from(JSON.stringify(v)).toString("base64url");
  const header = encode({ alg: "EdDSA", typ: "JWT" });
  const issue = (seconds: number) => {
    const body =
      header +
      "." +
      encode({
        sub: "synthetic",
        aud: "test",
        exp: Math.floor(Date.now() / 1000) + seconds,
      });
    return (
      body +
      "." +
      sign(null, Buffer.from(body), privateKey).toString("base64url")
    );
  };
  const api = server(async (value) => {
    const [h, p, s, ...rest] = value.split(".");
    if (
      !p ||
      !s ||
      rest.length ||
      h !== header ||
      !verify(
        null,
        Buffer.from(h + "." + p),
        publicKey,
        Buffer.from(s, "base64url"),
      )
    )
      return null;
    const claims = JSON.parse(Buffer.from(p, "base64url").toString("utf8"));
    return claims.aud === "test" && claims.exp * 1000 > Date.now()
      ? claims.sub
      : null;
  }, {});
  await new Promise<void>((ok) => api.listen(0, "127.0.0.1", ok));
  try {
    const address = api.address();
    if (!address || typeof address === "string") throw Error();
    const valid = issue(30);
    const url = "http://127.0.0.1:" + address.port + "/v1/intent";
    const payload = { text: "Bravo 80 AZN POS", consent: true };
    for (const [name, body, bearer, status] of [
      ["signed", payload, valid, 200],
      ["invalid amount field", { ...payload, amount: 1 }, valid, 400],
      ["missing consent", { text: payload.text }, valid, 400],
      ["no token", payload, "", 401],
      ["expired", payload, issue(-10), 401],
      ["tampered", payload, valid + "xx", 401],
    ] as const) {
      const res = await fetch(url, {
        method: "POST",
        body: JSON.stringify(body),
        headers: {
          "Content-Type": "application/json",
          ...(bearer ? { Authorization: "Bearer " + bearer } : {}),
        },
      });
      const data = await res.json();
      console.log(
        "POST /v1/intent",
        name,
        res.status,
        data.error ?? data.source,
      );
      assert.equal(res.status, status);
      if (status === 200) {
        assert.equal(data.result.amount_minor, 8000);
        assert.equal(data.result.merchant, "Bravo");
        assert.equal(data.result.execute_payment, false);
      } else
        assert.deepEqual(data, { error: status === 401 ? "AUTH" : "INPUT" });
    }
    const foreign = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + valid,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...payload, text: "Bravo 20RUB ABB olmadan" }),
    });
    const { result } = await foreign.json();
    assert.equal(foreign.status, 200);
    assert.equal(result.currency, "OTHER");
    assert.equal(result.exclude_bank, "ABB");
    assert.equal(result.needs_clarification, true);
    assert.equal(result.execute_payment, false);
    console.log(
      "POST /v1/intent currency and exclusion",
      foreign.status,
      "clarification required",
    );
  } finally {
    api.close();
  }
});
