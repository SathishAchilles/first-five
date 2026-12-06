import { expect, test } from "@playwright/test";

test.describe("no-login demo workspace", () => {
  test("a fresh browser opening /app lands on the populated sample store", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByText("Sample store. All data is fictional.").first()).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/app\/websites/);
    await expect(page.getByRole("link", { name: /Skin & Co\./ }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset demo" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Builder sign in" })).toBeVisible();
  });

  test("deep links work, refresh keeps the workspace, and Reset restores it", async ({ page }) => {
    await page.goto("/app/opportunities");
    const row = (name: string) => page.locator("ol > li").filter({ has: page.getByRole("heading", { name }) });
    const skin = () => row("Make skin-type information clearer");
    await expect(skin()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("ol > li").first()).toContainText("Make skin-type information clearer");
    const url = page.url();
    await skin().getByRole("combobox", { name: "Effort" }).selectOption("high");
    // Effort high drops it below "Show delivery costs earlier".
    await expect(page.locator("ol > li").first()).toContainText("Show delivery costs earlier");
    await page.reload();
    await expect(page).toHaveURL(url);
    await expect(skin().getByRole("combobox", { name: "Effort" })).toHaveValue("high");
    await page.getByRole("button", { name: "Reset demo" }).click();
    await page.getByRole("button", { name: "Yes, reset" }).click();
    await expect(page.getByText("Demo reset.")).toBeVisible();
    await page.goto("/app/opportunities");
    await expect(page.locator("ol > li").first()).toContainText("Make skin-type information clearer");
    await expect(skin().getByRole("combobox", { name: "Effort" })).toHaveValue("low");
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
    await expect(a.getByText("142 of 320 sessions")).toBeVisible({ timeout: 20_000 });
    await expect(b.getByText("142 of 320 sessions")).toBeVisible({ timeout: 20_000 });
    expect(a.url()).not.toBe(b.url());
  });
});
