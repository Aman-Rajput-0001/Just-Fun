// Run against a local Next server with the upstream migrations applied.
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const url = new URL(process.env.APP_URL || "http://127.0.0.1:3000");
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
const browser = await chromium.launch();
try {
  for (const width of [390, 768, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(60000);
    await page.goto(url.href, { timeout: 120000 });
    const form = page.locator('form[role="search"]');
    await expect(form).toBeVisible();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const toggle = page.getByRole("group", { name: "Buy or rent" }).filter({ visible: true });
    await expect(form.getByText("Max budget", { exact: false })).toBeVisible();
    await form.locator('[name="max"]').selectOption("15000000");
    const rent = width === 390;
    if (rent) {
      await toggle.getByRole("button", { name: "Rent" }).click();
      await expect(form.getByText("Max monthly rent", { exact: false })).toBeVisible({ timeout: 30000 });
      await expect(form.locator('[name="max"]')).toHaveValue("");
      await form.locator('[name="max"]').selectOption("40000");
    }
    await form.locator('[name="q"]').fill("Sector 67");
    await form.locator('[name="bhk"]').selectOption("3");
    const submit = width === 768 ? '[name="view"]' : '[type="submit"]';
    await form.locator(submit).click();
    await page.waitForURL("**/search?**");
    const params = new URL(page.url()).searchParams;
    assert.equal(params.get("view"), width === 768 ? "map" : null);
    assert.equal(params.get("p"), rent ? "rent" : "sale");
    assert.equal(params.get("city"), "Gurugram");
    assert.equal(params.get("max"), rent ? "40000" : "15000000");
    assert.equal(params.get("bhk"), "3");
    assert.equal(params.get("q"), "Sector 67");
    await expect(page.locator("h1")).toContainText("Gurugram");
    await page.close();
  }
} finally {
  await browser.close();
}
