import { expect, test } from "@playwright/test";

const MAIN = "Make verified ingredient information easier to find";

test.describe("no-login demo workspace", () => {
  test("a fresh browser opening /app lands on the populated VELORA overview", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByText("Sample store. All data is fictional.").first()).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/app\/websites\/[^/]+\/overview/);
    await expect(page.getByRole("heading", { name: "VELORA Skin" })).toBeVisible();
    await expect(page.getByText("9 of 40 sessions").first()).toBeVisible();
    await expect(page.getByText("Keep testing. The gap could still be chance.").first()).toBeVisible();
    await expect(page.getByText(/\$[\d,]+/).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset demo" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Builder sign in" })).toBeVisible();
    await expect(page.getByText(/₹|waitlist|invitation code/i)).toHaveCount(0);
  });

  test("every workspace section opens a populated page", async ({ page }) => {
    await page.goto("/app");
    const nav = page.getByRole("navigation", { name: "App" }).first();
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const [name, text] of [
      ["Acquisition", "Channel performance"],
      ["Shopper journeys", "Shopper 001"],
      ["Customer feedback", "I couldn't find whether it's fragrance-free."],
      ["Opportunities", MAIN],
      ["Experiments", "Full ingredient list next to Add to cart"],
      ["Overview", "What shoppers told us"],
    ] as const) {
      await nav.getByRole("link", { name }).click();
      await expect(page.getByText(text).first()).toBeVisible({ timeout: 20_000 });
    }
    await expect(nav.getByRole("link", { name: "Settings" })).toHaveCount(0);
  });

  test("opportunities show actions; only page changes offer an experiment; edits persist and Reset restores", async ({ page }) => {
    await page.goto("/app/opportunities");
    const rows = page.locator("ol > li");
    await expect(rows).toHaveCount(6, { timeout: 20_000 });
    const row = (name: string) => rows.filter({ has: page.getByRole("heading", { name }) });
    await expect(row(MAIN)).toContainText("9 of 40 sessions");
    await expect(row(MAIN)).toContainText("Improve the page");

    await row(MAIN).getByRole("button", { name: "Why this rank" }).click();
    await expect(row(MAIN).getByRole("link", { name: "Design an experiment" })).toBeVisible();

    const ads = row("Match the glow ad to the cream it sells");
    await ads.getByRole("button", { name: "Why this rank" }).click();
    await expect(ads.getByRole("link", { name: "Design an experiment" })).toHaveCount(0);
    await expect(ads).toContainText("First Five doesn't change your ads.");
    await ads.getByRole("combobox", { name: "Recommended action" }).selectOption("keep_investigating");
    await expect(ads).toContainText("Keep investigating");
    await page.reload();
    await expect(row("Match the glow ad to the cream it sells")).toContainText("Keep investigating", { timeout: 20_000 });

    await page.getByRole("button", { name: "Reset demo" }).click();
    await page.getByRole("button", { name: "Yes, reset" }).click();
    await expect(page.getByText("Demo reset.")).toBeVisible();
    await page.goto("/app/opportunities");
    await expect(row("Match the glow ad to the cream it sells")).toContainText("Review the ads", { timeout: 20_000 });
  });

  test("experiments show three outcomes and the running test's recommendation", async ({ page }) => {
    await page.goto("/app/experiments");
    const list = page.locator("ul > li").filter({ has: page.locator("a[href*='/experiments/']") });
    await expect(list).toHaveCount(3, { timeout: 20_000 });
    for (const outcome of ["Inconclusive", "Positive", "Negative"]) await expect(page.getByText(outcome, { exact: true }).first()).toBeVisible();
    await page.getByRole("link", { name: /Full ingredient list next to Add to cart/ }).click();
    await expect(page.getByText("24 of 1,000 visitors").first()).toBeVisible();
    await expect(page.getByText("30 of 1,000 visitors").first()).toBeVisible();
    await expect(page.getByText(/Keep testing\. The gap could still be chance\./)).toBeVisible();
    await expect(page.getByText(/Approved by the store owner/)).toBeVisible();
  });

  test("Builder sign in reaches the real login form", async ({ page }) => {
    await page.goto("/app");
    await page.getByRole("link", { name: "Builder sign in" }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByLabel("Email")).toBeVisible();
  });

  test("two browsers get separate stores", async ({ browser }) => {
    const a = await (await browser.newContext()).newPage();
    const b = await (await browser.newContext()).newPage();
    await a.goto("/app/opportunities");
    await b.goto("/app/opportunities");
    await expect(a.getByText("9 of 40 sessions").first()).toBeVisible({ timeout: 20_000 });
    await expect(b.getByText("9 of 40 sessions").first()).toBeVisible({ timeout: 20_000 });
    expect(a.url()).not.toBe(b.url());
  });
});
