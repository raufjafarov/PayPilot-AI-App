import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { intent, parse, type Intent } from "../../shared/intent.ts";
type Env = Record<string, string | undefined>;
const required = z.string().trim().min(1);
export function provider(env: Env) {
  const name = z
    .enum(["gemini", "cloudflare", "groq", "ollama"])
    .parse(env.AI_PROVIDER);
  const model = required
    .max(128)
    .regex(/^[\w@/.:-]+$/)
    .parse(env.AI_MODEL);
  if (name === "gemini")
    return { name, model, key: required.parse(env.GEMINI_API_KEY) } as const;
  if (name === "groq")
    return {
      name,
      model,
      key: required.parse(env.GROQ_API_KEY),
      url: "https://api.groq.com/openai/v1/chat/completions",
    } as const;
  if (name === "cloudflare") {
    const account = z
      .string()
      .regex(/^[a-f0-9]{32}$/i)
      .parse(env.CLOUDFLARE_ACCOUNT_ID);
    return {
      name,
      model,
      key: required.parse(env.CLOUDFLARE_API_TOKEN),
      url:
        "https://api.cloudflare.com/client/v4/accounts/" +
        account +
        "/ai/v1/chat/completions",
    } as const;
  }
  const url = z
    .string()
    .regex(/^http:\/\/(?:localhost|127\.0\.0\.1):\d{2,5}$/)
    .parse(env.LOCAL_MODEL_BASE_URL);
  return { name, model, key: null, url: url + "/api/chat" } as const;
}
type Config = ReturnType<typeof provider>;
export type Transport = {
  post: typeof fetch;
  gemini: (
    key: string,
    model: string,
    contents: string,
    signal: AbortSignal,
  ) => Promise<string | undefined>;
};
const live: Transport = {
  post: fetch,
  gemini: async (key, model, contents, signal) =>
    (
      await new GoogleGenAI({ apiKey: key }).models.generateContent({
        model,
        contents,
        config: {
          abortSignal: signal,
          responseMimeType: "application/json",
          maxOutputTokens: 350,
        },
      })
    ).text,
};
const instructions =
  "Extract only the user intent as JSON. Amount in hundredths, unknown fields null. No actions, rates or advice. Schema: " +
  JSON.stringify(z.toJSONSchema(intent));
export async function extract(
  text: string,
  config: Config,
  io = live,
): Promise<Intent> {
  const signal = AbortSignal.timeout(8000);
  const { name, key, model } = config;
  let answer: unknown;
  if (name === "gemini")
    answer = await io.gemini(
      key,
      model,
      instructions + "\nInput: " + JSON.stringify(text),
      signal,
    );
  else {
    const messages = [
      { role: "system", content: instructions },
      { role: "user", content: text },
    ];
    const res = await io.post(config.url, {
      method: "POST",
      redirect: "error",
      signal,
      headers: {
        "Content-Type": "application/json",
        ...(key ? { Authorization: "Bearer " + key } : {}),
      },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        ...(name === "ollama"
          ? { format: "json", options: { num_predict: 350 } }
          : { max_tokens: 350 }),
      }),
    });
    if (!res.ok) throw Error("PROVIDER_FAILURE");
    const data = await res.json();
    answer =
      name === "ollama"
        ? data.message?.content
        : data.choices?.[0]?.message?.content;
  }
  return intent.parse(JSON.parse(z.string().max(4096).parse(answer)));
}
// Remote information is a suggestion only. Never resolve ambiguous amounts, undo a
// cancellation, infer a different currency or drop a bank exclusion.
export async function suggest(text: string, env: Env, io = live) {
  const local = parse(text);
  if (!env.AI_PROVIDER || local.intent !== "compare_cards")
    return { result: local, source: "local" };
  const candidate = await extract(text, provider(env), io);
  if (
    candidate.intent !== local.intent ||
    candidate.amount_minor !== local.amount_minor ||
    candidate.currency !== local.currency ||
    candidate.exclude_bank !== local.exclude_bank ||
    candidate.channel !== local.channel ||
    (local.merchant && candidate.merchant !== local.merchant)
  )
    return { result: local, source: "local" };
  return {
    result: {
      ...candidate,
      needs_clarification:
        local.needs_clarification || candidate.needs_clarification,
    },
    source: env.AI_PROVIDER,
  };
}
