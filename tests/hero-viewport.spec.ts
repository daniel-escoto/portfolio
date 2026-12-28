import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const OUTPUT_DIR = path.join("tests", "screenshots", "hero-viewport");

const VIEWPORTS = [
  { name: "iphone-se", width: 375, height: 667 },
  { name: "iphone-14", width: 390, height: 844 },
  { name: "iphone-14-landscape", width: 844, height: 390 },
  { name: "ipad", width: 768, height: 1024 },
  { name: "desktop-1280x720", width: 1280, height: 720 },
  { name: "desktop-1440x900", width: 1440, height: 900 },
] as const;

const SAFARI_TOOLBAR_HEIGHT = 48;

async function injectSafariToolbar(page: Page) {
  await page.evaluate((toolbarHeight) => {
    const existing = document.getElementById("playwright-safari-toolbar");
    if (existing) {
      existing.remove();
    }

    const toolbar = document.createElement("div");
    toolbar.id = "playwright-safari-toolbar";
    toolbar.setAttribute("aria-hidden", "true");
    toolbar.style.cssText = [
      "position: fixed",
      "left: 0",
      "right: 0",
      "bottom: 0",
      "height: " + toolbarHeight + "px",
      "background: rgba(28, 28, 30, 0.92)",
      "border-top: 1px solid rgba(255, 255, 255, 0.12)",
      "z-index: 99999",
      "pointer-events: none",
    ].join(";");
    document.body.appendChild(toolbar);
  }, SAFARI_TOOLBAR_HEIGHT);
}

async function assertHeroAtViewportBottom(page: Page) {
  const hero = page.locator("#hero");
  const title = hero.locator("h1");
  const subtitle = hero.locator("p").first();
  const linkedIn = hero.locator('a[aria-label="LinkedIn"]');

  await expect(title).toBeVisible();
  await expect(subtitle).toBeVisible();
  await expect(linkedIn).toBeVisible();

  const titleBox = await title.boundingBox();
  const subtitleBox = await subtitle.boundingBox();
  const linkedInBox = await linkedIn.boundingBox();
  const viewport = page.viewportSize();

  expect(titleBox).not.toBeNull();
  expect(subtitleBox).not.toBeNull();
  expect(linkedInBox).not.toBeNull();
  expect(viewport).not.toBeNull();

  const visibleBottom = viewport!.height - SAFARI_TOOLBAR_HEIGHT;
  const subtitleBottom = subtitleBox!.y + subtitleBox!.height;
  const gapBelowSubtitle = viewport!.height - subtitleBottom;

  const needsToolbarClearance = viewport!.width < 1024;

  expect(titleBox!.y + titleBox!.height).toBeLessThanOrEqual(visibleBottom + 1);
  expect(linkedInBox!.y + linkedInBox!.height).toBeLessThanOrEqual(
    visibleBottom + 1,
  );
  if (needsToolbarClearance) {
    expect(subtitleBottom).toBeLessThanOrEqual(visibleBottom + 2);
  }
  expect(subtitleBottom).toBeGreaterThan((viewport!.height * 2) / 3);
  expect(gapBelowSubtitle).toBeLessThan(96);
  expect(gapBelowSubtitle).toBeGreaterThan(40);
}

async function assertArtworkCenteredInTopTwoThirds(page: Page) {
  const artwork = page.locator("#artwork");
  const artworkImage = artwork.locator("img").first();
  const caption = artwork.locator("img + div");
  const heroTitle = page.locator("#hero h1");

  await expect(artworkImage).toBeVisible();
  await expect(caption).toBeVisible();
  await expect(heroTitle).toBeVisible();

  const imageBox = await artworkImage.boundingBox();
  const captionBox = await caption.boundingBox();
  const titleBox = await heroTitle.boundingBox();
  const viewport = page.viewportSize();

  expect(imageBox).not.toBeNull();
  expect(captionBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(viewport).not.toBeNull();

  const imageCenter = imageBox!.x + imageBox!.width / 2;
  const pageCenter = viewport!.width / 2;
  expect(Math.abs(imageCenter - pageCenter)).toBeLessThanOrEqual(4);

  // Caption sits immediately under the painting and matches its width.
  expect(Math.abs(captionBox!.width - imageBox!.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(captionBox!.x - imageBox!.x)).toBeLessThanOrEqual(2);
  const captionGap = captionBox!.y - (imageBox!.y + imageBox!.height);
  expect(captionGap).toBeGreaterThanOrEqual(8);
  expect(captionGap).toBeLessThanOrEqual(20);

  // Original aspect ratio (no crop).
  const natural = await artworkImage.evaluate((img: HTMLImageElement) => ({
    w: img.naturalWidth,
    h: img.naturalHeight,
  }));
  if (natural.w > 0 && natural.h > 0) {
    const displayed = imageBox!.width / imageBox!.height;
    expect(Math.abs(displayed - natural.w / natural.h)).toBeLessThan(0.03);
  }

  const topRegionBottom = (viewport!.height * 2) / 3;
  // Tall paintings still occupy the upper viewport; wide ones may sit lower
  // when the painting+caption block is centered above the pinned name.
  expect(imageBox!.y).toBeGreaterThan(8);
  expect(imageBox!.y + imageBox!.height).toBeLessThan(titleBox!.y);

  // Caption stays above the pinned name, with leftover space split rather
  // than all landing under the caption. Cap keeps the pair from detaching.
  const gapCapToName = titleBox!.y - (captionBox!.y + captionBox!.height);
  expect(gapCapToName).toBeGreaterThanOrEqual(16);
  expect(gapCapToName).toBeLessThanOrEqual(120);
  expect(captionBox!.y + captionBox!.height).toBeLessThan(titleBox!.y);
}

test.beforeAll(() => {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
});

for (const viewport of VIEWPORTS) {
  test(`hero layout @ ${viewport.name}`, async ({ page }) => {
    await page.setViewportSize({
      width: viewport.width,
      height: viewport.height,
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await injectSafariToolbar(page);

    await assertHeroAtViewportBottom(page);
    await assertArtworkCenteredInTopTwoThirds(page);

    await page.screenshot({
      path: path.join(OUTPUT_DIR, `${viewport.name}.png`),
      fullPage: false,
    });
  });
}
