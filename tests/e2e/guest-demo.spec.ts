import { expect, test } from "@playwright/test";

const MAIN = "Make verified ingredient information easier to find";

test.describe("no-login demo workspace", () => {
  test("a fresh browser opening /app lands on the populated VELORA overview", async ({ page }) => {
    await page.goto("/app");
    await expect(page.getByText("Sample store. All data is fictional.").first()).toBeVisible({ timeout: 20_000 });
    await expect(page).toHaveURL(/\/app\/websites\/[^/]+\/overview/);
    await expect(page.getByRole("heading", { name: "VELORA Skin" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your store today" })).toBeVisible();
    await expect(page.getByText("Here's what needs your attention.")).toBeVisible();
    await expect(page.getByText("9 of 40 sensitive-skin shoppers").first()).toBeVisible();
    await expect(page.getByText("Keep testing. The gap could still be chance.").first()).toBeVisible();
    await expect(page.getByText(/\$[\d,]+/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Review opportunity" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Reset sample store" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Guided walkthrough" })).toBeVisible();
    // One navigation for the sample store: no store tabs, no back link, no builder sign-in or exit in guest UI.
    await expect(page.getByRole("navigation", { name: "Sections" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "← Stores" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Builder sign in" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Exit demo" })).toHaveCount(0);
    await expect(page.getByText("Sample store", { exact: true })).toBeVisible();
    await expect(page.getByText("Connected", { exact: true })).toHaveCount(0);
    await expect(page.locator("a[href*='velora-skin.example']")).toHaveCount(0);
    await expect(page.getByText(/₹|waitlist|invitation code/i)).toHaveCount(0);
  });

  test("every workspace section opens a populated page", async ({ page }) => {
    await page.goto("/app");
    const nav = page.getByRole("navigation", { name: "App" }).first();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(nav.getByRole("link")).toHaveText(["Overview", "Opportunities", "Experiments", "Analytics"]);
    for (const [name, text] of [
      ["Opportunities", MAIN],
      ["Experiments", "Full ingredient list next to Add to cart"],
      ["Overview", "Your store today"],
      ["Analytics", "Channel performance"],
    ] as const) {
      await nav.getByRole("link", { name }).click();
      await expect(page.getByText(text).first()).toBeVisible({ timeout: 20_000 });
    }
    const analytics = page.getByRole("navigation", { name: "Sections" });
    await analytics.getByRole("link", { name: "Shopper journeys" }).click();
    await expect(page.getByText("Shopper 001").first()).toBeVisible({ timeout: 20_000 });
    await analytics.getByRole("link", { name: "Customer feedback" }).click();
    await expect(page.getByText("I couldn't find whether it's fragrance-free.").first()).toBeVisible({ timeout: 20_000 });
    await expect(nav.getByRole("link", { name: "Analytics" })).toHaveAttribute("aria-current", "page");
  });

  test("opportunity detail shows behaviour, feedback, interpretation, the proposed change and the experiment together", async ({ page }) => {
    await page.goto("/app/overview");
    await page.getByRole("link", { name: "Review opportunity" }).first().click();
    await expect(page.getByRole("heading", { level: 2, name: MAIN })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("region", { name: /What shoppers did/ })).toContainText("9 of 40 sensitive-skin shoppers");
    await expect(page.getByRole("region", { name: /What shoppers said/ })).toContainText("“");
    await expect(page.getByRole("region", { name: "First Five's interpretation" })).toBeVisible();
    await expect(page.getByText("Proposed improvement")).toBeVisible();
    await expect(page.getByRole("region", { name: "Experiment" }).getByRole("link", { name: /Full ingredient list next to Add to cart/ })).toBeVisible();
    await page.getByRole("link", { name: "← All opportunities" }).click();
    await expect(page.getByText("What to fix first")).toBeVisible();
  });

  test("opportunities show actions; only page changes offer an experiment; edits persist and Reset restores", async ({ page }) => {
    await page.goto("/app/opportunities");
    const rows = page.locator("ol > li");
    await expect(rows).toHaveCount(6, { timeout: 20_000 });
    const row = (name: string) => rows.filter({ has: page.getByRole("heading", { name }) });
    await expect(row(MAIN)).toContainText("9 of 40 sensitive-skin shoppers");
    await expect(row(MAIN).getByRole("combobox", { name: "Recommended action" })).toHaveValue("improve_page");
    await expect(page.locator("ol").getByText(/\bsessions\b/)).toHaveCount(0);

    await row(MAIN).getByRole("button", { name: "Why this rank" }).click();
    await expect(row(MAIN).getByRole("link", { name: "Design an experiment" })).toBeVisible();
    // Explain with AI: labelled by where the text came from (hidden if the server doesn't offer it).
    const explain = row(MAIN).getByRole("button", { name: "Explain this with AI" });
    if (await explain.count()) {
      await explain.click();
      await expect(row(MAIN).getByText(/Written by First Five AI from this evidence|Summary from the evidence/)).toBeVisible({ timeout: 30_000 });
    }

    // Fixed work sits after open work, in its own group.
    await expect(page.getByRole("heading", { name: "Already done" })).toBeVisible();

    const ads = row("Match the glow ad to the cream it sells");
    await ads.getByRole("button", { name: "Why this rank" }).click();
    await expect(ads.getByRole("link", { name: "Design an experiment" })).toHaveCount(0);
    await expect(ads).toContainText("First Five doesn't change your ads.");
    await ads.getByRole("combobox", { name: "Recommended action" }).selectOption("keep_investigating");
    await expect(ads.getByRole("combobox", { name: "Recommended action" })).toHaveValue("keep_investigating");
    await page.reload();
    await expect(row("Match the glow ad to the cream it sells").getByRole("combobox", { name: "Recommended action" })).toHaveValue("keep_investigating", { timeout: 20_000 });

    // After a reset nothing may ask for the old project id again (no 404s, no console errors).
    const notFound: string[] = [];
    const consoleErrors: string[] = [];
    page.on("response", (r) => {
      if (r.status() === 404 && r.url().includes("/api/")) notFound.push(r.url());
    });
    page.on("console", (m) => {
      if (m.type() === "error") consoleErrors.push(m.text());
    });
    await page.getByRole("button", { name: "Reset sample store" }).click();
    await page.getByRole("button", { name: "Yes, reset" }).click();
    await expect(page.getByText("Sample store reset.")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "VELORA Skin" })).toBeVisible({ timeout: 20_000 });
    await page.waitForLoadState("networkidle");
    expect(notFound).toEqual([]);
    expect(consoleErrors).toEqual([]);
    await page.goto("/app/opportunities");
    await expect(row("Match the glow ad to the cream it sells").getByRole("combobox", { name: "Recommended action" })).toHaveValue("review_ads", { timeout: 20_000 });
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
    await expect(page.getByText(/Sample draft|Written by First Five AI from this evidence|Template|Written by you/).first()).toBeVisible();
  });

  test("shopper journeys list the followed shoppers and open a timeline", async ({ page }) => {
    await page.goto("/app/journeys");
    await expect(page.getByRole("heading", { name: "Journeys we followed" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/not the store's conversion rate/)).toBeVisible();
    await expect(page.getByText(/of 120 shoppers/)).toHaveCount(0);
    await page.getByRole("link", { name: /Shopper 001/ }).click();
    await expect(page.getByRole("heading", { name: "Shopper 001" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole("link", { name: "← Journeys we followed" })).toBeVisible();
    await expect(page.getByText(/Participants|Studies|Closed/)).toHaveCount(0);
  });

  test("acquisition explains that followed journeys are not the store's conversion rate", async ({ page }) => {
    await page.goto("/app/acquisition");
    await expect(page.getByText(/journeys we followed bought/).first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/participant|study link/i)).toHaveCount(0);
  });

  test("builders still reach the real login form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByLabel("Email")).toBeVisible();
  });

  test("two browsers get separate stores", async ({ browser }) => {
    const a = await (await browser.newContext()).newPage();
    const b = await (await browser.newContext()).newPage();
    await a.goto("/app/opportunities");
    await b.goto("/app/opportunities");
    await expect(a.getByText("9 of 40 sensitive-skin shoppers").first()).toBeVisible({ timeout: 20_000 });
    await expect(b.getByText("9 of 40 sensitive-skin shoppers").first()).toBeVisible({ timeout: 20_000 });
    expect(a.url()).not.toBe(b.url());
  });
});
