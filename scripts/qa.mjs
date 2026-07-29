import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  headless: true,
  executablePath:
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  args: ["--no-sandbox"],
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const consoleErrors = [];
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

try {
  await page.goto("http://localhost:3107", {
    waitUntil: "domcontentloaded",
  });

  await page.getByRole("heading", {
    name: "A better way to pick the next place.",
  }).waitFor();
  await page.screenshot({
    path: "/tmp/philly-nest-login.png",
    fullPage: true,
  });

  await page.getByLabel("Shared password").fill("wrong-password");
  await page.getByRole("button", { name: "Open the shortlist" }).click();
  await page.getByText("That password does not match.").waitFor();

  await page.getByLabel("Shared password").fill("Fairmount!26");
  await page.getByRole("button", { name: "Open the shortlist" }).click();
  await page.getByRole("heading", {
    name: "Ten places worth a closer look.",
  }).waitFor();

  assert.equal(await page.locator(".apartment-card").count(), 10);
  await page.screenshot({
    path: "/tmp/philly-nest-desktop.png",
    fullPage: true,
  });

  const brokenImages = await page.locator(".card-image img").evaluateAll(
    (images) =>
      images
        .filter((image) => image.naturalWidth === 0)
        .map((image) => image.getAttribute("src"))
  );
  console.log("BROKEN_IMAGES", JSON.stringify(brokenImages));

  await page.locator("#neighborhood").selectOption("Midtown Village");
  assert.equal(await page.locator(".apartment-card").count(), 1);
  await page.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await page.locator(".apartment-card").count(), 10);

  await page
    .locator(".apartment-card")
    .filter({ hasText: "Glassworks" })
    .getByRole("button", { name: "View details" })
    .click();
  await page
    .locator(".detail-drawer")
    .getByRole("heading", { name: "Glassworks" })
    .waitFor();
  await page.getByRole("button", { name: "Vote this one cool" }).click();
  await page.getByRole("heading", { name: "Who is voting?" }).waitFor();
  await page.getByLabel("First name").fill("Harry");
  await page.getByRole("button", { name: "Save and vote" }).click();
  await page.getByText("Voted for Glassworks").waitFor();
  await page.getByRole("button", { name: "Voted cool" }).click();
  await page.getByText("Vote removed").waitFor();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", {
    name: "Ten places worth a closer look.",
  }).waitFor();
  await page.screenshot({
    path: "/tmp/philly-nest-mobile.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("heading", { name: "Filters" }).waitFor();
  await page.screenshot({
    path: "/tmp/philly-nest-mobile-filters.png",
    fullPage: false,
  });

  console.log("QA_OK", JSON.stringify({ consoleErrors }));
} finally {
  await browser.close();
}
