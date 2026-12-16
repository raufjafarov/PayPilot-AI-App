import test from "node:test";
import assert from "node:assert/strict";
import { invalidFixture } from "../scripts/scan-policy.ts";

test("SQL fixture checks catch literal logins, including comments", () => {
  const file = "backend/fixture.SQL";
  assert.ok(invalidFixture(file, "-- demo" + "@example.org"));
  assert.ok(invalidFixture(file, "-- passcode: " + "1234"));
  assert.equal(invalidFixture(file, "select 'test@example.invalid'"), false);
  assert.equal(invalidFixture(file, "select auth.uid()"), false);
});

test("the public environment template permits names with empty values only", () => {
  const path = ".env.example";
  assert.equal(invalidFixture(path, "MODEL=\r\nPUBLIC_HOST=\r\n"), false);
  assert.ok(invalidFixture(path, "MODEL=nonempty"));
  assert.ok(invalidFixture(path, "MODEL= "));
  assert.ok(invalidFixture(path, "# private note"));
});
