import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { serve } from "../scripts/serve.mjs";
import { mkdirSync } from "node:fs";
const app = serve(0);
const browser = await chromium.launch();
mkdirSync("artifacts", { recursive: true });
try {
  for (const [width, colorScheme] of [
    [390, "dark"],
    [1250, "light"],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height: 950 },
      colorScheme,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.name));
    page.setDefaultTimeout(15000);
    const url = "http://127.0.0.1:" + app.address().port;
    page.on("request", (req) => {
      if (!req.url().startsWith(url + "/")) errors.push("external request");
    });
    const click = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const fill = (name, value) =>
      page.getByLabel(name, { exact: true }).first().fill(value);
    const see = async (text) =>
      page.getByText(text, { exact: false }).first().waitFor();
    await page.goto(url);
    await see("Kartlarım");
    await page.screenshot({ path: "artifacts/start-" + width + ".png" });
    await context.setOffline(true);
    await click("Nümunəyə bax");
    await see("+1,10 ₼");
    await page.screenshot({
      path: "artifacts/demo-" + width + ".png",
      fullPage: true,
    });
    await fill("Kateqoriya qalığı ₼", "4");
    await see("+0,00 ₼");
    await fill("Kateqoriya qalığı ₼", "");
    await see("Limit məlum deyil");
    assert.equal(await page.getByText("+0,00 ₼", { exact: false }).count(), 0);
    await click("Nümunədən çıx");
    await fill("Mağaza", "Bravo");
    await fill("Alış · AZN", "80");
    await click("ABB Tam Visa");
    await click("Unibank UCard");
    await click("☆ Bravo · Sevimli");
    for (const [i, rate] of ["5", "2"].entries()) {
      for (const [label, value] of [
        ["Faiz %", rate],
        ["Komissiya ₼", "0"],
        ["Kateqoriya qalığı ₼", i ? "5" : "0,50"],
        ["Ümumi qalıq ₼", "5"],
      ])
        await page.getByLabel(label, { exact: true }).nth(i).fill(value);
      await click("Uyğunam · kateqoriya aktivdir");
    }
    await page
      .getByRole("button", { name: "ABB Tam Visa", exact: true })
      .last()
      .click();
    await see("+1,10 ₼");
    await click("Büdcə");
    await fill("Büdcə ₼", "100");
    await fill("Məbləğ ₼", "20");
    await click("Qeydi saxla");
    await see("Qalıq · 80,00 ₼");
    await click("EN");
    await context.setOffline(false);
    await page.reload();
    await see("My cards");
    await click("Budget");
    await see("Remaining · 80.00 ₼");
    await click("Assistant");
    await fill("Question", "Bravo 20 AZN ödə");
    await see("Payments are unavailable");
    await fill("Question", "Bravo 20RUB");
    await see("Only AZN is supported");
    assert.equal(await page.getByText("Review in comparison").count(), 0);
    await fill("Question", "Bravo 80 AZN pos ABB olmadan");
    await see("Excluded · ABB");
    await click("Review in comparison");
    await see("ABB excluded");
    assert.equal(await page.getByText("+1.10 ₼", { exact: false }).count(), 0);
    await click("Assistant");
    await fill("Question", "Bravo 80 AZN pos");
    await click("Review in comparison");
    await see("+1.10 ₼");
    await click("Settings");
    await click("Export");
    const data = await page.getByLabel("JSON").inputValue();
    assert.equal(JSON.parse(data).entries.length, 1);
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    await click("Delete locally");
    await click("Confirm replacement or deletion");
    await see("Kartlarım");
    await click("Ayarlar");
    await fill("JSON", data);
    await click("İdxal");
    await click("Əvəzləmə və ya silməni təsdiqlə");
    await click("Budget");
    await see("Remaining · 80.00 ₼");
    const recorded = JSON.parse(data).entries[0].date;
    const previous = new Date(recorded.slice(0, 7) + "-01T00:00:00Z");
    previous.setUTCDate(0);
    await fill("Date", previous.toISOString().slice(0, 10));
    await fill("Amount ₼", "20");
    await click("Save record");
    await click("Reserve monthly");
    await see("Remaining · 60.00 ₼");
    await click("Link expense");
    await click("Link " + recorded + " · 20.00 ₼");
    await see("Remaining · 80.00 ₼");
    await page.reload();
    await see("My cards");
    await click("Budget");
    await see("Remaining · 80.00 ₼");
    await click("Recorded · Unlink");
    await see("Remaining · 60.00 ₼");
    await click("Stop reserving");
    await see("Remaining · 80.00 ₼");
    assert.equal(
      await page.getByRole("button", { name: "Remove", exact: true }).count(),
      2,
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    console.log(width, "reserve, link, reload, unlink and stop OK");
    assert.deepEqual(errors, []);
    await context.close();
    console.log(width, colorScheme, "OK");
  }
} finally {
  await browser.close();
  app.close();
}
