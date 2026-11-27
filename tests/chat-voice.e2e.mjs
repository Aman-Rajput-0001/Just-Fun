import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chromium, expect } from "@playwright/test";
import fs from "node:fs/promises";

const origin = "http://127.0.0.1:3455";
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", "3455"],
  {
    env: { ...process.env, APP_URL: origin, OWNER_HOST: "" },
    stdio: "ignore",
  },
);
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    try {
      if ((await fetch(origin + "/about")).ok) break;
    } catch {
      /* starting */
    }
    if (attempt > 40) throw Error("Voice test server did not start");
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  await context.addInitScript(() => {
    window.__voiceInstances = [];
    window.SpeechRecognition = class {
      constructor() {
        window.__voiceInstances.push(this);
      }
      start() {
        this.started = true;
        this.onstart?.();
      }
      stop() {
        this.stopped = true;
        this.onend?.();
      }
      abort() {
        this.aborted = true;
        this.onend?.();
      }
      emit(text) {
        this.onresult?.({ results: [[{ transcript: text }]] });
      }
      error(error) {
        this.onerror?.({ error });
        this.onend?.();
      }
    };
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  let posted;
  await page.route("**/api/chat", async (route) => {
    posted = route.request().postDataJSON();
    await route.fulfill({ json: { text: "Test response", properties: [] } });
  });
  await page.goto(origin + "/about", { waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: "Chat with Bricko", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Bricko", exact: true });
  const input = dialog.getByRole("textbox", {
    name: "Your message",
    exact: true,
  });
  const start = () =>
    dialog.getByRole("button", { name: "Start voice input", exact: true });
  const stop = () =>
    dialog.getByRole("button", { name: "Stop voice input", exact: true });
  await input.fill("Buy");
  await start().click();
  assert.equal(
    await page.evaluate(() => window.__voiceInstances.at(-1).lang),
    "hi-IN",
  );
  await expect(input).toBeDisabled();
  await expect(
    dialog.getByRole("button", { name: "Send", exact: true }),
  ).toBeDisabled();
  await page.evaluate(() =>
    window.__voiceInstances.at(-1).emit("Gurugram mein"),
  );
  await page.evaluate(() =>
    window.__voiceInstances.at(-1).emit("Gurugram mein 3 BHK"),
  );
  await expect(input).toHaveValue("Buy Gurugram mein 3 BHK");
  assert.equal(posted, undefined, "Voice must not auto-send");
  await stop().click();
  await expect(input).toBeEnabled();
  await dialog
    .getByRole("combobox", { name: "Voice language" })
    .selectOption("en-IN");
  await input.fill("");
  await start().click();
  assert.equal(
    await page.evaluate(() => window.__voiceInstances.at(-1).lang),
    "en-IN",
  );
  await page.evaluate(() =>
    window.__voiceInstances.at(-1).emit("Show homes under three crore"),
  );
  await stop().click();
  await input.fill("Show homes under two crore");
  await dialog.getByRole("button", { name: "Send", exact: true }).click();
  await expect(
    dialog.getByText("Test response", { exact: true }),
  ).toBeVisible();
  assert.equal(posted.messages.at(-1).text, "Show homes under two crore");
  await start().click();
  await page.evaluate(() =>
    window.__voiceInstances.at(-1).error("not-allowed"),
  );
  await expect(dialog.getByRole("status")).toContainText("permission blocked");
  await start().click();
  await page.evaluate(() => window.__voiceInstances.at(-1).error("no-speech"));
  await expect(dialog.getByRole("status")).toContainText("Awaaz nahi mili");
  await input.fill("");
  await start().click();
  await page.evaluate(() =>
    window.__voiceInstances.at(-1).emit("x".repeat(1100)),
  );
  await expect(input).toHaveValue("x".repeat(1000));
  await expect(dialog.getByRole("status")).toContainText("limit reached");
  await input.fill("");
  await start().click();
  await dialog.getByRole("button", { name: "Close chat" }).click();
  assert.equal(
    await page.evaluate(() => window.__voiceInstances.at(-1).aborted),
    true,
  );
  await page
    .getByRole("button", { name: "Chat with Bricko", exact: true })
    .click();
  await expect(start()).toBeEnabled();
  await expect(input).toBeEnabled();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const field = await input.boundingBox();
    const mic = await start().boundingBox();
    assert(field && mic);
    assert(mic.x >= field.x && mic.x + mic.width <= field.x + field.width);
    assert(mic.y >= field.y && mic.y + mic.height <= field.y + field.height);
    assert.equal((await start().innerText()).trim(), "");
    assert.equal(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
      true,
    );
  }
  await fs.mkdir(".tmp-projects/netlify-test", { recursive: true });
  await page.screenshot({
    path: ".tmp-projects/netlify-test/bricko-voice-controls.png",
  });
  assert.deepEqual(pageErrors, []);
  const unsupported = await browser.newContext();
  await unsupported.addInitScript(() => {
    window.SpeechRecognition = undefined;
    window.webkitSpeechRecognition = undefined;
  });
  const fallback = await unsupported.newPage();
  await fallback.goto(origin + "/about", { waitUntil: "networkidle" });
  await fallback
    .getByRole("button", { name: "Chat with Bricko", exact: true })
    .click();
  await expect(
    fallback.getByRole("button", { name: "Start voice input", exact: true }),
  ).toBeDisabled();
  await expect(
    fallback.getByText(
      "Voice input is unavailable in this browser. You can still type your message.",
    ),
  ).toBeVisible();
  await fallback
    .getByRole("textbox", { name: "Your message", exact: true })
    .fill("Typing still works");
  console.log(
    "PASS: Hindi/Hinglish and English locale selection, interim replacement, explicit send, permission/no-speech errors, length cap, microphone cleanup, responsive controls, unsupported browser typing fallback. Recognition events are mocked; real speech accuracy needs a microphone check.",
  );
} finally {
  await browser?.close();
  server.kill();
}
