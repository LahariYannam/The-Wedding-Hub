import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { test } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";
import next from "next";
import { chromium, type Page } from "playwright-core";

const password = randomBytes(20).toString("hex");
const newEmail = () => randomUUID() + "@example.com";

async function signUp(page: Page, email = newEmail()) {
  await page.goto("/signup");
  await page.fill("#name", "Wedding Test");
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
  await page.waitForSelector("#brideName");
}

async function fillDetails(page: Page) {
  await page.fill("#brideName", "  రాధ  ");
  await page.fill("#groomName", "Jay");
  await page.fill("#weddingDate", "2028-02-29");
  await page.fill("#city", "Hyderabad");
  await page.selectOption("#timeZone", "America/Los_Angeles");
  await page.click("button[type=submit]");
  await page.waitForSelector("h1:focus");
  assert.equal(await page.inputValue("#title"), "రాధ & Jay");
  assert.match(await page.innerText("aside"), /29 February 2028/);
}

async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    "Page should fit the viewport");
}

test("wedding setup and editing in Chrome with a disposable database", { timeout: 240_000 }, async (t) => {
  const url = new URL(process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000");
  assert.ok(url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname) && url.port,
    "Build and run this test with a local HTTP origin and port.");
  // Bind first. Never send test requests to a running development server.
  const server = createServer();
  server.listen(Number(url.port), url.hostname);
  await once(server, "listening");
  t.after(() => { server.close(); server.closeAllConnections(); });

  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1, ip: "127.0.0.1" } });
  t.after(async () => {
    try {
      await mongoose.disconnect();
    } finally {
      await mongo.stop();
    }
  });
  Object.assign(process.env, {
    NODE_ENV: "production", MONGODB_URI: mongo.getUri("onboarding_test"),
    AUTH_SECRET: randomBytes(32).toString("hex"),
    RESEND_API_KEY: "test-only", RESEND_FROM_EMAIL: "qa@example.com",
  });
  const app = next({ dev: false, hostname: url.hostname, port: Number(url.port) });
  t.after(() => app.close());
  await app.prepare();
  server.on("request", app.getRequestHandler());

  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const errors: Error[] = [];
  function trackErrors(page: Page) {
    page.on("pageerror", (error) => errors.push(error));
  }
  for (const width of [360, 1366]) {
    await t.test(`${width}px · keyboard, preview, retry, two tabs and returning sign-in`, async (t) => {
      const context = await browser.newContext({
        baseURL: url.origin, viewport: { width, height: 800 },
        isMobile: width < 600, hasTouch: width < 600, timezoneId: "America/Los_Angeles",
      });
      t.after(() => context.close());
      context.on("page", trackErrors);
      const page = await context.newPage();
      const email = newEmail();
      await page.goto("/account");
      await page.waitForURL("**/login");
      await signUp(page, email);
      await checkWidth(page);
      if (width > 900) assert.match(await page.innerText("aside"), /Bride & Groom/);
      assert.equal(await page.inputValue("#timeZone"), "Asia/Kolkata");
      await page.press("button[type=submit]", "Enter");
      await page.waitForSelector("#brideName:focus");
      assert.equal(await page.locator('[aria-invalid="true"]').count(), 4);
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement?.id), "groomName");

      await fillDetails(page);
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement?.id), "title");
      await page.fill("#title", "Our wedding");
      await page.fill("#description", "Day one\nDay two");
      assert.match(await page.innerText("aside"), /Our wedding/);
      await checkWidth(page);
      await page.getByRole("button", { name: "Back" }).press("Enter");
      await page.waitForSelector("h1:focus");
      assert.equal(await page.inputValue("#city"), "Hyderabad");
      await page.click("button[type=submit]");
      assert.equal(await page.inputValue("#title"), "Our wedding");
      assert.equal(await page.inputValue("#description"), "Day one\nDay two");

      const other = await context.newPage();
      await other.goto("/account");
      await other.waitForSelector("#brideName");
      await page.route("**/api/wedding", (route) => route.abort(), { times: 1 });
      const create = page.getByRole("button", { name: "Create wedding" });
      await create.click();
      await page.waitForSelector('[role="alert"]:focus');
      assert.equal(await page.inputValue("#title"), "Our wedding");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.ok(await create.evaluate((button) => button.matches(":focus")));
      await page.keyboard.press("Enter");

      for (const tab of [page, other]) {
        await tab.getByText("Your wedding · Admin").waitFor();
        assert.match(await tab.innerText("aside"), /29 February 2028/);
        await checkWidth(tab);
      }
      await page.reload();
      await page.getByText("Your wedding · Admin").waitFor();
      await page.getByRole("button", { name: "Sign out" }).click();
      await other.waitForURL("**/login");
      await other.fill("#email", email);
      await other.fill("#password", password);
      await other.click("button[type=submit]");
      await other.getByText("Your wedding · Admin").waitFor();
      assert.match(await other.innerText("main"), /America\/Los_Angeles/);
      assert.match(await other.innerText("aside"), /Our wedding/);
    });
  }

  for (const width of [360, 1366]) {
    await t.test(`${width}px · edit, discard, validate, retry and sync saved changes`, async (t) => {
      const context = await browser.newContext({
        baseURL: url.origin, viewport: { width, height: 800 }, isMobile: width < 600, hasTouch: width < 600,
      });
      t.after(() => context.close());
      context.on("page", trackErrors);
      const page = await context.newPage();
      await signUp(page);
      await fillDetails(page);
      await page.click("button[type=submit]");
      const edit = page.getByRole("button", { name: "Edit wedding details" });
      await edit.waitFor();
      const other = await context.newPage();
      await other.goto("/account");
      await other.getByText("Your wedding · Admin").waitFor();
      const dialog = page.getByRole("dialog", { name: "Edit wedding details" });
      const save = dialog.getByRole("button", { name: "Save changes" });
      await edit.press("Enter");
      await dialog.waitFor();
      assert.ok(await save.isDisabled());
      assert.equal(await page.inputValue("#city"), "Hyderabad");
      assert.equal(await page.inputValue("#timeZone"), "America/Los_Angeles");
      await page.keyboard.press("Tab");
      assert.equal(await page.evaluate(() => document.activeElement?.id), "brideName");
      await page.fill("#brideName", "Asha");
      assert.equal(await page.inputValue("#title"), "Asha & Jay");
      page.once("dialog", (prompt) => prompt.dismiss());
      await page.keyboard.press("Escape");
      assert.equal(await page.inputValue("#brideName"), "Asha");
      page.once("dialog", (prompt) => prompt.accept());
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await page.waitForSelector('button[aria-haspopup="dialog"]:focus');
      await edit.click();
      assert.equal(await page.inputValue("#brideName"), "రాధ");
      await page.fill("#city", " ");
      await save.click();
      await page.waitForSelector("#city:focus");
      assert.equal(await page.getAttribute("#city", "aria-invalid"), "true");
      await page.fill("#city", "Pune");
      await page.fill("#title", "Our celebration");
      await page.fill("#groomName", "Ravi");
      await page.fill("#weddingDate", "2029-04-15");
      await page.selectOption("#timeZone", "Asia/Kolkata");
      await page.fill("#description", "An evening with family.");
      assert.match(await dialog.innerText(), /Our celebration/);
      assert.match(await dialog.innerText(), /15 April 2029/);
      assert.ok(await dialog.evaluate((node) => node.scrollWidth <= node.clientWidth));
      await page.route("**/api/wedding", (route) => route.abort(), { times: 1 });
      await save.click();
      await page.waitForSelector('dialog [role="alert"]:focus');
      assert.equal(await page.inputValue("#description"), "An evening with family.");
      const response = page.waitForResponse("**/api/wedding");
      await save.click();
      const result = await response;
      assert.equal(result.status(), 200);
      assert.equal(result.request().method(), "PATCH");
      assert.ok(result.request().headers()["x-wedding-version"]);
      assert.equal(result.request().postDataJSON().brideName, undefined);
      await page.getByText("Wedding details saved.").waitFor();
      for (const tab of [page, other]) {
        await tab.getByText("An evening with family.").waitFor();
        assert.match(await tab.innerText("aside"), /Our celebration/);
        assert.match(await tab.innerText("aside"), /Pune/);
        assert.match(await tab.innerText("main"), /Asia\/Kolkata/);
      }
      await page.reload();
      await edit.click();
      assert.equal(await page.inputValue("#groomName"), "Ravi");
      assert.equal(await page.inputValue("#weddingDate"), "2029-04-15");
      await page.fill("#title", "");
      await page.fill("#description", "");
      await save.click();
      // The dialog's live preview changes before the saved account view does.
      await dialog.waitFor({ state: "hidden" });
      await page.locator("aside").getByText("రాధ & Ravi").waitFor();
      assert.doesNotMatch(await page.innerText("main"), /An evening with family/);
    });
  }

  await t.test("a second open editor keeps its draft and cannot overwrite a newer revision", async (t) => {
    const context = await browser.newContext({ baseURL: url.origin });
    t.after(() => context.close());
    context.on("page", trackErrors);
    const page = await context.newPage();
    await signUp(page);
    await fillDetails(page);
    await page.click("button[type=submit]");
    await page.getByText("Your wedding · Admin").waitFor();
    const other = await context.newPage();
    await other.goto("/account");
    for (const tab of [page, other]) {
      await tab.getByRole("button", { name: "Edit wedding details" }).click();
    }
    await other.fill("#city", "My draft");
    await page.fill("#city", "New location");
    await page.getByRole("button", { name: "Save changes" }).click();
    await other.getByText(/updated elsewhere/).waitFor();
    assert.equal(await other.inputValue("#city"), "My draft");
    assert.ok(await other.getByRole("button", { name: "Save changes" }).isDisabled());
    other.once("dialog", (prompt) => prompt.accept());
    await other.keyboard.press("Escape");
    await other.getByRole("button", { name: "Edit wedding details" }).click();
    assert.equal(await other.inputValue("#city"), "New location");
  });

  await t.test("a missed account change cannot save the old draft to the new account", async (t) => {
    const page = await browser.newPage({ baseURL: url.origin });
    trackErrors(page);
    t.after(() => page.close());
    await signUp(page);
    await fillDetails(page);
    // Change the cookie without notifying the tab, as can happen while it is suspended.
    const switched = await page.request.post("/api/auth/signup", {
      headers: { Origin: url.origin }, data: { name: "Other", email: newEmail(), password },
    });
    assert.equal(switched.status(), 201);
    const response = page.waitForResponse("**/api/wedding");
    await page.click("button[type=submit]");
    assert.equal((await response).status(), 409);
    await page.waitForSelector("#brideName");
    assert.equal(await page.inputValue("#brideName"), "");
    assert.equal((await page.request.get("/api/wedding")).status(), 404);
  });

  await t.test("both steps and long saved details fit a narrow screen with enlarged text", async (t) => {
    const page = await browser.newPage({ baseURL: url.origin, viewport: { width: 320, height: 740 } });
    trackErrors(page);
    t.after(() => page.close());
    await signUp(page);
    const enlarged = "html { font-size: 32px }";
    await page.addStyleTag({ content: enlarged });
    await checkWidth(page);
    await fillDetails(page);
    await page.fill("#title", "W".repeat(250));
    await page.fill("#description", "D".repeat(1000));
    await checkWidth(page);
    await page.click("button[type=submit]");
    await page.getByText("Your wedding · Admin").waitFor();
    await page.addStyleTag({ content: enlarged });
    await checkWidth(page);
    await page.getByRole("button", { name: "Edit wedding details" }).click();
    const editor = page.getByRole("dialog");
    await editor.waitFor();
    assert.ok(await editor.evaluate((node) =>
      [node, node.querySelector("form > div")!].every((part) => part.scrollWidth <= part.clientWidth)));
    await page.keyboard.press("Escape");
    await editor.waitFor({ state: "hidden" });
  });

  await t.test("a temporary outage permits retry and an expired session returns to sign-in", async (t) => {
    const page = await browser.newPage({ baseURL: url.origin });
    trackErrors(page);
    t.after(() => page.close());
    await signUp(page);
    await fillDetails(page);
    await page.route("**/api/wedding", (route) => route.fulfill({ status: 503 }), { times: 1 });
    await page.click("button[type=submit]");
    await page.waitForSelector('[role="alert"]:focus');
    assert.match(await page.innerText('[role="alert"]'), /temporarily unavailable/);
    assert.equal(await page.inputValue("#title"), "రాధ & Jay");
    await page.context().clearCookies();
    await page.click("button[type=submit]");
    await page.waitForURL("**/login");
    assert.equal(await page.locator("#title").count(), 0);
  });

  await t.test("retry after a lost success response opens the one saved wedding", async (t) => {
    const page = await browser.newPage({ baseURL: url.origin });
    trackErrors(page);
    t.after(() => page.close());
    await signUp(page);
    await fillDetails(page);
    await page.fill("#title", "");
    await page.route("**/api/wedding", async (route) => {
      const saved = await route.fetch();
      assert.equal(saved.status(), 201);
      await route.abort();
    }, { times: 1 });
    await page.click("button[type=submit]");
    await page.getByRole("alert").waitFor();
    const retry = page.waitForResponse("**/api/wedding");
    await page.click("button[type=submit]");
    assert.equal((await retry).status(), 409);
    await page.getByText("Your wedding · Admin").waitFor();
    assert.match(await page.innerText("aside"), /రాధ & Jay/);
  });
  assert.deepEqual(errors, []);
});
