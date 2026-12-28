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

async function assertArtworkLeftAlignedInTopTwoThirds(page: Page) {
  const artwork = page.locator("#artwork");
  const artworkImage = artwork.locator("img").first();
  const caption = artwork.locator("img + div");
  const heroTitle = page.locator("#hero h1");
  const library = page.locator("#library > div");
  const experience = page.locator("#experience > div");

  await expect(artworkImage).toBeVisible();
  await expect(caption).toBeVisible();
  await expect(heroTitle).toBeVisible();

  const imageBox = await artworkImage.boundingBox();
  const captionBox = await caption.boundingBox();
  const titleBox = await heroTitle.boundingBox();
  const libraryBox = await library.boundingBox();
  const experienceBox = await experience.boundingBox();
  const viewport = page.viewportSize();

  expect(imageBox).not.toBeNull();
  expect(captionBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(libraryBox).not.toBeNull();
  expect(experienceBox).not.toBeNull();
  expect(viewport).not.toBeNull();

  // Painting, caption, and name share one left edge (not centered in the column).
  expect(Math.abs(imageBox!.x - titleBox!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(captionBox!.x - titleBox!.x)).toBeLessThanOrEqual(2);
  // Caption matches painting width.
  expect(Math.abs(captionBox!.width - imageBox!.width)).toBeLessThanOrEqual(2);
  // Page column left edge aligns with Library / Experience content.
  expect(Math.abs(titleBox!.x - libraryBox!.x)).toBeLessThanOrEqual(2);
  expect(Math.abs(titleBox!.x - experienceBox!.x)).toBeLessThanOrEqual(2);

  const topRegionBottom = (viewport!.height * 2) / 3;
  const blockTop = imageBox!.y;
  const blockBottom = captionBox!.y + captionBox!.height;
  const blockCenter = (blockTop + blockBottom) / 2;
  const topRegionCenter = topRegionBottom / 2;
  const spaceAbove = blockTop;
  const spaceBelow = topRegionBottom - blockBottom;

  expect(blockBottom).toBeLessThanOrEqual(topRegionBottom + 2);
  expect(blockTop).toBeGreaterThan(16);
  expect(blockCenter).toBeGreaterThanOrEqual(topRegionCenter - viewport!.height * 0.02);
  expect(blockCenter).toBeLessThanOrEqual(topRegionCenter + viewport!.height * 0.06);
  expect(spaceAbove).toBeGreaterThanOrEqual(spaceBelow - viewport!.height * 0.04);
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
    await assertArtworkLeftAlignedInTopTwoThirds(page);

    await page.screenshot({
      path: path.join(OUTPUT_DIR, `${viewport.name}.png`),
      fullPage: false,
    });
  });
}
