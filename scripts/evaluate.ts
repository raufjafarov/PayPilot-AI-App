import { readFileSync } from "node:fs";
import { parse, intent, type Intent } from "../shared/intent.ts";
const lines = readFileSync("tests/fixtures/paypilot-az.jsonl", "utf8")
  .trim()
  .split("\n");
if (lines.length !== 40) throw Error("INCOMPLETE_DATASET");
const fields = Object.keys(intent.shape) as (keyof Intent)[];
const scores = new Map(fields.map((f) => [f, 0]));
let passed = 0;
for (const line of lines) {
  const { id, input, expected } = JSON.parse(line);
  const actual = parse(input);
  intent.parse(expected);
  const failures = fields.filter((k) => {
    if (actual[k] !== expected[k]) return true;
    scores.set(k, scores.get(k)! + 1);
    return false;
  });
  if (failures.length) console.log(id, failures.join(","));
  else passed++;
}
for (const [field, score] of scores)
  console.log(field, score + "/" + lines.length);
console.log("All fields", passed + "/" + lines.length);
if (passed !== lines.length) process.exitCode = 1;
