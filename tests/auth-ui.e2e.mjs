// Run with APP_URL pointing to a local Next server with migrated PostgreSQL.
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";

const url = new URL(process.env.APP_URL || "http://127.0.0.1:3000");
assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
const browser = await chromium.launch();
try {
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const dark = width === 390;
    await page.clock.setFixedTime(new Date(2026, 0, 1, dark ? 21 : 12));
    for (const path of ["/login", "/forgot-password", "/reset-password", "/verify-email", "/owner/login"]) {
      const response = await page.goto(new URL(path, url).href, { timeout: 90000 });
      assert.equal(response.status(), 200);
      await expect(page.locator("html")).toHaveAttribute("data-theme", dark ? "dark" : "light");
      await expect(page.locator(".auth-page, .auth-recovery")).toBeVisible();
      await expect(page.locator('[aria-controls="customer-enquiry"], [aria-label="Chat with Vani"]')).toHaveCount(0);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (path === "/login") {
        await page.getByRole("tab", { name: "Sign Up" }).click();
        await expect(page.locator('input[name="name"]')).toBeVisible();
        await page.getByRole("tab", { name: "Log In" }).click();
        await expect(page.getByText("Forgot password?")).toHaveAttribute("href", "/forgot-password");
      }
    }
    await page.close();
  }
} finally {
  await browser.close();
}
