const canary = crypto.randomUUID();
const sessionMarker = crypto.randomUUID();
import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { serve } from "../scripts/serve.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { publicConfig } from "../scripts/env.mjs";
import { parse } from "../shared/intent.ts";
const mock = "https://fixture." + "supabase.co";
const env = {
  ...process.env,
  EXPO_PUBLIC_SUPABASE_URL: mock,
  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_" + "test",
  EXPO_PUBLIC_API_BASE_URL: "https://api.example.invalid",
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
  let questions = 0;
  await page.route("**/*", async (route) => {
    const u = route.request().url();
    if (u.startsWith(url + "/")) return route.continue();
    if (u === env.EXPO_PUBLIC_API_BASE_URL + "/v1/intent") {
      questions++;
      assert.equal(
        route.request().headers().authorization,
        "Bearer " + sessionMarker,
      );
      const payload = route.request().postDataJSON();
      assert.deepEqual(payload, { text: "Bravo 15 USD", consent: true });
      return route.fulfill({ json: { result: parse(payload.text) } });
    }
    if (u.startsWith(mock + "/auth/v1/token?grant_type=password"))
      return route.fulfill({
        json: {
          access_token: sessionMarker,
          refresh_token: crypto.randomUUID(),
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
  await click("Köməkçi");
  await page.getByLabel("Sual").fill("Bravo 15 USD");
  await see("Yalnız AZN");
  assert.equal(questions, 0);
  await click("Bu mətni bir dəfə göndər");
  await see("Təklif · Bravo · —");
  assert.equal(questions, 1);
  assert.equal(await page.getByText("15,00 ₼", { exact: false }).count(), 0);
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
