import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { PrismaClient } from "@prisma/client";

const url = process.env.APP_URL;
for (const target of [url, process.env.DATABASE_URL]) {
  assert(["localhost", "127.0.0.1"].includes(new URL(target).hostname), "Use a local app and test database");
}

const db = new PrismaClient();
const browser = await chromium.launch();
const name = "Contact Test " + Date.now();
const phone = "9" + Math.floor(100000000 + Math.random() * 900000000);
const message = "Please call after 5 pm.";
try {
  const page = await browser.newPage();
  await page.goto(new URL("/contact", url).href);
  const main = page.locator("main");
  const floor = (label) => main.getByRole("button", { name: label, exact: true });
  const body = main.locator("textarea");
  await main.locator('a[href="tel:+919509292910"]').waitFor();
  await page.locator('a[href="/contact"][aria-current="page"]').first().waitFor({ state: "attached" });
  await floor("Buy").press("Enter");
  assert.match(await body.inputValue(), /buy/);
  await floor("Rent").click();
  assert.match(await body.inputValue(), /rental/);
  await main.locator('[name="name"]').fill(name);
  await body.fill(message);

  for (const width of [320, 390, 768, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Contact us" }).click();
  await floor("Sell").click();
  assert.equal(await body.inputValue(), message);
  assert.equal(await main.locator('[name="name"]').inputValue(), name);
  await main.locator('[name="phone"]').fill(phone);
  const consent = main.locator('[name="consent"]');
  assert.equal(await consent.evaluate(el => el.validity.valueMissing), true);
  await consent.check();
  await main.getByRole("button", { name: "Send enquiry" }).click();
  await main.getByText(/Your enquiry has been received/).waitFor({ timeout: 15000 });
  const lead = await db.crmLead.findFirstOrThrow({ where: { name, phone } });
  assert.equal(lead.source, "contact_page");
  assert.equal(lead.campaign, "Sell");
  assert.equal(lead.message, message);
  console.log("Contact navigation, topics, mobile layout and CRM submission passed");
} finally {
  await browser.close();
  const lead = await db.crmLead.findFirst({ where: { name, phone } });
  if (lead) {
    await db.notification.deleteMany({ where: { href: "/owner/crm/" + lead.id, title: { contains: name } } });
    await db.crmLead.delete({ where: { id: lead.id } });
  }
  await db.$disconnect();
}
