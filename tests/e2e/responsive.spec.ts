import { expect, test } from "@playwright/test";

test("mobile navigation and layouts have no horizontal overflow", async ({ page }) => {
  for (const path of ["/", "/sample-report", "/signup", "/access", "/waitlist", "/redeem", "/privacy", "/judges", "/judge", "/tour"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(1);
  }
  // Marketing menu keeps every item on small screens.
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const menu = page.locator("#marketing-menu");
  for (const name of ["How it works", "Product", "For judges", "See it in action"]) await expect(menu.getByRole("link", { name })).toBeVisible();
  // The demo app works on a phone, with no login.
  await page.goto("/app");
  await expect(page.getByText("Sample store. All data is fictional.").first()).toBeVisible({ timeout: 20_000 });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "/app").toBeLessThanOrEqual(1);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("navigation", { name: "App" }).getByRole("link", { name: "Opportunities" }).click();
  await expect(page).toHaveURL(/\/opportunities/);
});

for (const width of [360, 390, 768, 1280, 1440]) {
  test(`landing has no horizontal overflow at ${width}px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await ctx.close();
  });
}

test("hero CTA and visual sit in the first screen at laptop sizes; reduced motion shows the end state", async ({ browser }) => {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 1280, height: 800 },
  ]) {
    const ctx = await browser.newContext({ viewport, reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    const visual = page.getByTestId("hero-visual");
    await expect(visual).toContainText("First Five recommends");
    const box = await visual.boundingBox();
    expect(box && box.y + box.height, `visual at ${viewport.width}`).toBeLessThanOrEqual(viewport.height);
    const cta = await page.getByRole("link", { name: "See it in action" }).nth(1).boundingBox();
    expect(cta && cta.y + cta.height, `CTA at ${viewport.width}`).toBeLessThanOrEqual(viewport.height);
    await ctx.close();
  }
});
