import { expect, test, type Page } from "@playwright/test";

const STEPS = [
  "Meet VELORA",
  "Where shoppers come from",
  "What shoppers do",
  "What shoppers tell us",
  "Find the problem",
  "Improve the shopping experience",
  "Test and review",
  "Explore First Five",
];

async function expectStep(page: Page, n: number) {
  await expect(page.getByRole("heading", { level: 1, name: STEPS[n - 1] })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(`Step ${n} of 8`)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/judge\\?step=${n}$`));
  await expect(page.getByRole("navigation", { name: "Walkthrough steps" }).getByRole("button", { name: `Step ${n}: ${STEPS[n - 1]}` })).toHaveAttribute("aria-current", "step");
}

async function expectPlainCopy(page: Page) {
  const text = await page.locator("body").innerText();
  expect(text, "no em dashes in walkthrough copy").not.toContain("—");
  expect(text).not.toMatch(/\bTODO\b|lorem|SaaS Judge|SaaS version|Ecommerce version|Skin & Co/i);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page should not scroll sideways").toBeLessThanOrEqual(0);
}

const cont = (page: Page) => page.getByRole("contentinfo").getByRole("button", { name: "Continue" });

test.describe("For judges walkthrough", () => {
  // One visitor and one guest workspace for the whole walk, so the run creates as few workspaces as possible.
  test("a fresh visitor completes all eight steps with the main interactions", async ({ page }) => {
    test.setTimeout(180_000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/judge");
    await expectStep(page, 1);
    await expect(page.getByRole("link", { name: "Explore the product" }).first()).toBeVisible();
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(page.getByText("VELORA Skin").first()).toBeVisible();
    await page.getByRole("radio", { name: "Who is arriving, and what did they expect?" }).click();
    await expect(page.getByRole("button", { name: "See it in step 2" })).toBeVisible();
    await expectPlainCopy(page);

    // 2. Shopper contexts plus real acquisition numbers.
    await cont(page).click();
    await expectStep(page, 2);
    await expect(page.getByRole("radio", { name: "Google search" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText("A cream that's safe for sensitive skin")).toBeVisible();
    await page.getByRole("radio", { name: "Instagram ad" }).click();
    await expect(page.getByText("Dry, tight skin? Meet your new daily cream.")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Instagram ads, last/ })).toBeVisible();
    await expect(page.getByText("7,200").first()).toBeVisible();
    await page.getByRole("radio", { name: "Creator video" }).click();
    await expect(page.getByText(/First Five followed 30 shoppers from this source/)).toBeVisible();
    await expect(page.getByText(/Channel numbers are imported/)).toBeVisible();
    await expectPlainCopy(page);

    // Previous goes back, Continue returns.
    await page.getByRole("contentinfo").getByRole("button", { name: "Previous" }).click();
    await expectStep(page, 1);
    await cont(page).click();
    await expectStep(page, 2);

    // 3. Shopper 001's real session; inspect events and see the struggle.
    await cont(page).click();
    await expectStep(page, 3);
    await expect(page.getByText("Shopper 001")).toBeVisible();
    const events = page.getByRole("list", { name: "Session events" });
    await expect(events.getByText("Went back to Ingredients")).toBeVisible();
    await events.getByRole("button", { name: /Went back to Ingredients/ }).click();
    await expect(page.getByTestId("event-inspector")).toContainText("ff_element_clicked");
    await expect(page.getByText("This is where the shopper struggled.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Next event" }).click();
    await expect(page.getByTestId("event-inspector")).toContainText("ff_prompt_shown");

    // 4. The contextual question; answer it locally.
    await cont(page).click();
    await expectStep(page, 4);
    await page.getByRole("button", { name: "Show the question on the page" }).click();
    const dialog = page.getByRole("dialog", { name: "Question from First Five" });
    await expect(dialog.getByText("Was there anything you couldn't find about this product?")).toBeVisible();
    await dialog.getByText("Something else").click();
    await dialog.getByLabel("Your own answer").fill("Is it safe for eczema?");

    // Refresh mid-way: the step survives.
    await page.reload();
    await expectStep(page, 4);
    await page.getByRole("button", { name: "Show the question on the page" }).click();
    await dialog.getByText("Something else").click();
    await dialog.getByLabel("Your own answer").fill("Is it safe for eczema?");
    await dialog.getByRole("button", { name: "Send answer" }).click();
    await expect(page.getByTestId("recorded-answer")).toContainText("Is it safe for eczema?");
    await expect(page.getByText("It isn't sent to a real store.", { exact: false })).toBeVisible();
    await expect(page.getByText("I couldn't find whether it's fragrance-free.").first()).toBeVisible();
    await expectPlainCopy(page);

    // 5. Evidence to opportunity to action, from the real opportunities API.
    await cont(page).click();
    await expectStep(page, 5);
    await expect(page.getByRole("radio", { name: /Make verified ingredient information easier to find/ })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByTestId("pattern-count")).toHaveText(/9\s*of\s*40/);
    const actions = page.getByRole("list", { name: "Possible actions" });
    await expect(actions.locator("[data-recommended]")).toContainText("Improve the page");
    await page.getByRole("radio", { name: /Match the glow ad/ }).click();
    await expect(actions.locator("[data-recommended]")).toContainText("Review the ads");
    await page.getByRole("radio", { name: /smaller trial size/ }).click();
    await expect(actions.locator("[data-recommended]")).toContainText("Review the offer");
    // Explain the selected finding with AI (falls back to a summary of the evidence).
    await page.getByRole("button", { name: "Explain this with AI" }).click();
    await expect(page.getByTestId("explain-source")).toHaveText(/Written by First Five AI from this evidence|Summary from the evidence/, { timeout: 30_000 });
    await expect(page.getByTestId("explain-ai")).toContainText(/\w{20,}|\w+ \w+ \w+/);

    // 6. Before and after, then create and approve the experiment via the real API.
    await cont(page).click();
    await expectStep(page, 6);
    await expect(page.getByText("First Five never edits the store.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Create experiment" }).click();
    await page.getByRole("button", { name: "Approve experiment" }).click();
    await expect(page.getByText("Experiment approved")).toBeVisible({ timeout: 20_000 });

    // 7. The running test, the recommendation and the judge's own experiment.
    await cont(page).click();
    await expectStep(page, 7);
    await expect(page.getByText("2.4%").first()).toBeVisible();
    await expect(page.getByText("3.0%").first()).toBeVisible();
    await expect(page.getByTestId("recommendation")).toHaveText("Keep testing. The gap could still be chance.");
    await expect(page.getByText(/^Simulated results/)).toHaveCount(1);
    await expect(page.getByTestId("judge-your-experiment")).toContainText("Waiting for results");
    await expect(page.getByTestId("judge-your-experiment")).toContainText("Your experiment tests the same idea. The sample test below has been running for 9 days.");
    await expect(page.getByTestId("judge-your-experiment")).toContainText("purchase conversion");
    await page.getByRole("radio", { name: "Keep testing" }).click();
    await expect(page.getByText("Same as First Five.", { exact: false })).toBeVisible();
    await expectPlainCopy(page);

    // 8. Explore: deck, video, restart.
    await cont(page).click();
    await expectStep(page, 8);
    await expect(page.getByRole("link", { name: "Pitch deck" })).toHaveAttribute("href", /drive\.google\.com\/file\/d\/1PrPIBTeHqwNQbLhTFndqNRP9vZRalO7Y/);
    await expect(page.getByRole("link", { name: /Product video/ })).toHaveAttribute("href", "https://youtu.be/oRaEJBMUy5I");
    await page.getByRole("button", { name: "Play the product video" }).click();
    await expect(page.locator('iframe[src*="youtube-nocookie.com/embed/oRaEJBMUy5I"]')).toBeVisible();
    await expectPlainCopy(page);

    // Direct access to an earlier step.
    await page.goto("/judge?step=3");
    await expectStep(page, 3);
    await page.getByRole("navigation", { name: "Walkthrough steps" }).getByRole("button", { name: "Step 8: Explore First Five" }).click();
    await expectStep(page, 8);
    // Start over asks first (no browser dialog); Cancel keeps the step.
    await page.getByRole("button", { name: "Start the walkthrough over", exact: true }).click();
    const confirm = page.getByRole("group", { name: "Confirm start over" });
    await expect(confirm).toContainText("Start over? This also resets the sample store, so you can create the experiment again.");
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(confirm).toHaveCount(0);
    await expectStep(page, 8);
    // Yes resets the sample store, forgets the saved progress and lands on step 1.
    await page.getByRole("button", { name: "Restart the walkthrough", exact: true }).click();
    await confirm.getByRole("button", { name: "Yes, start over" }).click();
    await expectStep(page, 1);
    await expect(page).toHaveURL(/\/judge\?step=1$/);
    const saved = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("ff:judge:v1:")).map((k) => JSON.parse(localStorage.getItem(k)!)));
    expect(saved.every((p) => p.step === 1 && !p.experimentId)).toBe(true);

    // Explore the product reaches the app.
    await page.getByRole("banner").getByRole("link", { name: "Explore the product" }).click();
    await expect(page).toHaveURL(/\/app/);
    expect(errors).toEqual([]);
  });

  test("/judges and /tour redirect to /judge and keep the step", async ({ page }) => {
    await page.goto("/judges");
    await expect(page).toHaveURL(/\/judge\?step=1$/, { timeout: 20_000 });
    await page.goto("/tour?step=5");
    await expect(page).toHaveURL(/\/judge\?step=5$/);
    await expectStep(page, 5);
  });

  test("no sideways scroll at 390px", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) {
      await page.goto(`/judge?step=${n}`);
      await expectStep(page, n);
      await page.waitForLoadState("networkidle");
      await expectNoHorizontalScroll(page);
    }
  });
});
