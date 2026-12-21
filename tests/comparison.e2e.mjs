// Run against a local Next server connected to the same local test database.
import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { chromium, expect } from "@playwright/test";
import { comparisonIds } from "../lib/comparison.mjs";

assert.deepEqual(comparisonIds("5,5,-1,4,0,1.5,2147483648,3,2,1"), [5,4,3,2]);
assert.deepEqual(comparisonIds(["1", "2"]), []);
const url = new URL(process.env.APP_URL || "http://127.0.0.1:3000");
for (const host of [url.hostname, new URL(process.env.DATABASE_URL).hostname]) {
  assert.ok(["localhost", "127.0.0.1"].includes(host), "Local tests only");
}
const db = new PrismaClient();
const browser = await chromium.launch();
const tag = "Compare-" + randomUUID().slice(0, 8);
let owner;
try {
  owner = await db.user.create({ data: { role: "OWNER", name: tag, email: tag + "@example.test" } });
  const ids = [];
  for (let i = 0; i < 6; i++) {
    const listing = await db.property.create({ data: {
      title: tag + " " + i, locality: "Sector 67", city: "Gurugram",
      ownerId: owner.id, status: i === 5 ? "DRAFT" : "ACTIVE",
      type: "APARTMENT", purpose: "SALE", bedrooms: 3, bathrooms: 2,
      price: 10000000 + i * 100000, floor: i, superArea: 1400, amenities: ["Garden"],
    } });
    ids.push(listing.id);
  }
  for (const width of [390, 1366]) {
    const page = await browser.newPage({ baseURL: url.origin, viewport: { width, height: 850 } });
    page.setDefaultTimeout(60000);
    await page.goto("/search?q=" + tag);
    const toggle = i => page.getByRole("checkbox", { name: "Compare " + tag + " " + i });
    for (const i of [1,0,2,3]) await toggle(i).check();
    await expect(toggle(4)).toBeDisabled();
    await page.reload();
    await expect(toggle(1)).toBeChecked();
    await page.getByRole("link", { name: "Compare →" }).click();
    await page.waitForURL("**/compare?ids=*");
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByText("Link copied")).toBeVisible();
    const shared = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(new URL(shared).searchParams.get("ids"), [ids[1],ids[0],ids[2],ids[3]].join(","));
    const table = page.getByRole("table");
    await expect(table.locator("thead th")).toHaveCount(5);
    await expect(table.locator("thead th").nth(1)).toContainText(tag + " 1");
    await expect(table.getByText("Ground")).toBeVisible();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByLabel("Show differences only").check();
    await expect(table.getByText("Bedrooms")).toBeHidden();
    await expect(table.getByText("Listed price")).toBeVisible();
    await page.getByRole("button", { name: "Remove " + tag + " 1" }).click();
    await expect(table.locator("thead th")).toHaveCount(4);
    await page.getByRole("link", { name: "Add properties" }).click();
    await page.waitForURL("**/search?**");
    await expect(page.getByText("3/4 selected")).toBeVisible();
    await page.getByRole("button", { name: "Clear", exact: true }).click();
    await expect(page.getByLabel("Property comparison")).toHaveCount(0);
    await page.goto("/compare?ids=" + [ids[5],ids[1],ids[1],ids[0]].join(","));
    await expect(table.locator("thead th")).toHaveCount(3);
    await expect(page.getByText("Some listings are no longer available.")).toBeVisible();
    assert.ok(!(await page.content()).includes(tag + " 5"));
    await page.close();
    console.log(width, "passed");
  }
} finally {
  await browser.close();
  if (owner) {
    await db.property.deleteMany({ where: { ownerId: owner.id } });
    await db.user.delete({ where: { id: owner.id } });
  }
  await db.$disconnect();
}
