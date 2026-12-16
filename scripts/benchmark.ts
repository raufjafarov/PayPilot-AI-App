import { readFileSync } from "node:fs";
import { provider, extract } from "../backend/src/gateway.ts";
if (!process.argv.includes("--send-synthetic")) throw Error("OPT_IN_REQUIRED");
const config = provider(process.env);
let count = 0,
  correct = 0,
  failures = 0;
for (const line of readFileSync("tests/fixtures/paypilot-az.jsonl", "utf8")
  .trim()
  .split("\n")) {
  const { input, expected } = JSON.parse(line);
  count++;
  try {
    const result = await extract(input, config);
    if (Object.entries(result).every(([k, v]) => expected[k] === v)) correct++;
  } catch {
    failures++;
  }
}
console.log({ count, correct, failures });
