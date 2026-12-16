const canary = crypto.randomUUID();
import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { serve } from "../scripts/serve.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { publicConfig } from "../scripts/env.mjs";
const mock = "https://fixture." + "supabase.co";
const env = {
  ...process.env,
  EXPO_PUBLIC_SUPABASE_URL: mock,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_" + "test",
  EXPO_PUBLIC_API_BASE_URL: "",
  GEMINI_API_KEY: canary,
  EXPO_PUBLIC_UNLISTED: canary,
};
const build = () =>
  execFileSync(process.execPath, ["scripts/build.mjs"], { env });
const app = serve(0);
const browser = await chromium.launch();
try {
  build();
  assert.equal(
    readFileSync("dist/app.js", "utf8").includes(env.GEMINI_API_KEY),
    false,
  );
  const page = await browser.newPage();
  const url = "http://127.0.0.1:" + app.address().port;
  let logouts = 0,
    expired = false;
  await page.route("**/*", async (route) => {
    const u = route.request().url();
    if (u.startsWith(url + "/")) return route.continue();
    if (u.startsWith(mock + "/auth/v1/token?grant_type=password"))
      return route.fulfill({
        json: {
          access_token: "synthetic",
          refresh_token: "fake",
          expires_in: expired ? 2 : 3600,
          token_type: "bearer",
          user: { id: "fixture", aud: "authenticated" },
        },
      });
    if (u.startsWith(mock + "/auth/v1/logout")) {
      logouts++;
      return route.fulfill({ status: 204 });
    }
    return route.abort();
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  const see = (name) =>
    page.getByText(name, { exact: false }).first().waitFor();
  const login = async () => {
    await click("Ayarlar");
    await page.getByLabel("Email").fill("test@example.invalid");
    await page.getByLabel("PayPilot şifrəsi").fill("synthetic");
    await click("Giriş");
    await see("Hesab ·");
  };
  await page.goto(url);
  await click("ABB Tam Visa");
  await login();
  assert.equal(
    await page.getByRole("button", { name: "ABB Tam Visa" }).count(),
    1,
  );
  await click("Ayarlar");
  await click("Çıxış");
  await see("Qonaq ·");
  assert.equal(logouts, 1);
  assert.equal(
    await page.getByRole("button", { name: "ABB Tam Visa" }).count(),
    2,
  );
  expired = true;
  await login();
  await see("Qonaq ·");
  console.log("Mock login, isolation, sign-out, expiry and canary OK");
} finally {
  await browser.close();
  app.close();
  Object.assign(env, publicConfig());
  execFileSync(process.execPath, ["scripts/build.mjs"], { env });
}
