import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const baseUrl = process.env.BASE_URL || "http://localhost:3107";
const password = process.env.APP_PASSWORD || "harry";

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
  await page.goto(baseUrl, {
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

  await page.getByLabel("Shared password").fill(password);
  await page.getByRole("button", { name: "Open the shortlist" }).click();
  await page.getByRole("heading", {
    name: "Philadelphia rentals, ranked for real life.",
  }).waitFor();

  assert.equal(await page.locator(".apartment-card").count(), 25);
  await page.locator(".card-image img").evaluateAll((images) =>
    Promise.all(
      images.map(
        (image) =>
          new Promise((resolve) => {
            if (image.complete) {
              resolve();
              return;
            }
            image.addEventListener("load", resolve, { once: true });
            image.addEventListener("error", resolve, { once: true });
            image.loading = "eager";
          })
      )
    )
  );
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
  assert.deepEqual(brokenImages, []);
  console.log("BROKEN_IMAGES", JSON.stringify(brokenImages));

  await page.locator("#neighborhood").selectOption("Midtown Village");
  assert.equal(await page.locator(".apartment-card").count(), 1);
  await page.getByRole("button", { name: "Clear filters" }).click();
  assert.equal(await page.locator(".apartment-card").count(), 25);

  await page.locator("#property-type").selectOption("House / townhouse");
  assert.equal(await page.locator(".apartment-card").count(), 4);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByRole("button", { name: "2+ bed" }).click();
  assert.equal(await page.locator(".apartment-card").count(), 5);
  await page.getByRole("button", { name: "Clear filters" }).click();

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
  await page.locator(".detail-drawer .floating").click();

  await page.getByTitle("Map view").click();
  await page.locator(".apartment-map").waitFor();
  await page.locator(".leaflet-marker-icon").first().waitFor();
  await page.locator(".leaflet-tile-loaded").first().waitFor({
    timeout: 15_000,
  });
  assert.equal(await page.locator(".leaflet-marker-icon").count(), 25);
  await page
    .locator('.leaflet-marker-icon[title^="One City"]')
    .click();
  await page
    .locator(".map-property-panel")
    .getByRole("heading", { name: "One City" })
    .waitFor();
  await page.locator(".apartment-map-shell").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "/tmp/philly-nest-map-desktop.png",
    fullPage: false,
  });
  await page
    .locator(".map-property-panel")
    .getByRole("button", { name: "View details" })
    .click();
  await page
    .locator(".detail-drawer")
    .getByRole("heading", { name: "One City" })
    .waitFor();
  await page.locator(".detail-drawer .floating").click();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", {
    name: "Philadelphia rentals, ranked for real life.",
  }).waitFor();
  await page.screenshot({
    path: "/tmp/philly-nest-mobile.png",
    fullPage: false,
  });
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("heading", { name: "Filters" }).waitFor();
  await page.screenshot({
    path: "/tmp/philly-nest-mobile-filters.png",
    fullPage: false,
  });
  await page.locator(".filter-panel .panel-heading .icon-button").click();
  await page.getByTitle("Map view").click();
  await page.locator(".leaflet-marker-icon").first().waitFor();
  assert.equal(await page.locator(".leaflet-marker-icon").count(), 25);
  await page.locator(".apartment-map-shell").scrollIntoViewIfNeeded();
  await page.screenshot({
    path: "/tmp/philly-nest-map-mobile.png",
    fullPage: false,
  });

  console.log("QA_OK", JSON.stringify({ consoleErrors }));
} finally {
  await browser.close();
}
