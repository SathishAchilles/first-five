import { expect, test, type Page } from "@playwright/test";

const STAGES = [
  "Meet your demo business",
  "Understand where customers come from",
  "Follow a customer journey",
  "Discover customer problems",
  "Decide what to fix",
  "Create an experiment",
  "Understand experiment results",
  "Explore the actual application",
];

const stageHeading = (page: Page, n: number) => page.getByRole("heading", { level: 1, name: STAGES[n - 1] });

async function expectStage(page: Page, n: number) {
  await expect(stageHeading(page, n)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(`Stage ${n} of 8`)).toBeVisible();
  await expect(page.getByTestId("tour-hint")).toBeVisible();
}

async function expectPlainCopy(page: Page) {
  const text = await page.locator("body").innerText();
  expect(text, "no em dashes in tour copy").not.toContain("—");
  expect(text).not.toMatch(/\bTODO\b|lorem|placeholder/i);
}

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page should not scroll sideways").toBeLessThanOrEqual(0);
}

test.describe("guided tour", () => {
  // One visitor and one demo store for the whole walk, so the run creates as few guest workspaces as possible.
  test("a fresh visitor walks all eight stages, resumes, skips, creates an experiment and restarts", async ({ page }) => {
    test.setTimeout(180_000);
    await page.goto("/tour");
    await expectStage(page, 1);
    const stageList = page.getByRole("navigation", { name: "Tour stages" });
    for (const [i, name] of STAGES.entries()) await expect(stageList.getByRole("button", { name: `Stage ${i + 1}: ${name}` })).toBeVisible();
    await expect(stageList.getByRole("button", { name: `Stage 1: ${STAGES[0]}` })).toHaveAttribute("aria-current", "step");
    await expect(page.getByRole("button", { name: "Previous" })).toBeDisabled();
    await expect(page.getByText("Skin & Co.").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "The challenge" })).toBeVisible();
    await expect(page.getByText("Sample store. All data is fictional.").first()).toBeVisible();
    await expectPlainCopy(page);

    // 2. Channels from the real acquisition API.
    await page.getByRole("button", { name: "Next" }).click();
    await expectStage(page, 2);
    await expect(page.getByRole("radio", { name: "Conversion" })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByText("Instagram ads").first()).toBeVisible();
    await page.getByRole("radio", { name: "Traffic" }).click();
    await expect(page.getByRole("list", { name: "Channels by traffic" })).toBeVisible();
    await page.getByRole("radio", { name: "Finished the task" }).click();
    await expect(page.getByRole("list", { name: "Channels by finished the task" })).toBeVisible();
    await expectPlainCopy(page);

    // 3. One real session with observed, said and interpreted items.
    await page.getByRole("button", { name: "Next" }).click();
    await expectStage(page, 3);
    await expect(page.getByText("Observed").first()).toBeVisible();
    await expect(page.getByText("The shopper said").first()).toBeVisible();
    await expect(page.getByText("Our interpretation").first()).toBeVisible();
    await expect(page.getByText("I'm not sure if this suits sensitive skin.").first()).toBeVisible();
    await expect(page.getByText("Instagram ads").first()).toBeVisible();
    await expectPlainCopy(page);

    // 4. Problems with supporting sessions and quotes.
    await page.getByRole("button", { name: "Next" }).click();
    await expectStage(page, 4);
    const skin = page.getByRole("radio", { name: /Customers aren't sure which skin types/ });
    await skin.click();
    await expect(skin).toHaveAttribute("aria-checked", "true");
    await page.getByRole("button", { name: "Show supporting sessions" }).click();
    const supporting = page.locator("#tour-supporting");
    await supporting.getByRole("button", { name: /^Shopper / }).first().click();
    await expect(supporting.getByText("The shopper said").first()).toBeVisible();
    await expect(supporting.getByRole("link", { name: "Open this session in the app" })).toBeVisible();
    await expectPlainCopy(page);

    // Refresh on stage 4 resumes on stage 4.
    await page.reload();
    await expectStage(page, 4);

    // Skip: back to 1, then straight to 5.
    await stageList.getByRole("button", { name: `Stage 1: ${STAGES[0]}` }).click();
    await expectStage(page, 1);
    await stageList.getByRole("button", { name: `Stage 5: ${STAGES[4]}` }).click();
    await expectStage(page, 5);
    const ranked = page.locator("ol > li").filter({ has: page.getByRole("heading", { name: "Make skin-type information clearer" }) });
    await expect(ranked).toBeVisible();
    await ranked.getByRole("button", { name: "Why this rank" }).click();
    await expect(page.getByText("How the priority is worked out")).toBeVisible();
    // The picker defaults to the top opportunity that still needs work (skin type is already fixed in the sample store).
    await expect(page.getByLabel("Which one do you want to test in the next step?")).toHaveValue(/.+/);
    await expect(page.getByLabel("Which one do you want to test in the next step?").locator("option:checked")).toContainText("Show delivery costs earlier");
    await expectPlainCopy(page);

    // 6. Create, edit and approve a real experiment.
    await page.getByRole("button", { name: "Next" }).click();
    await expectStage(page, 6);
    await expect(page.getByText("First Five doesn't change your website")).toBeVisible();
    await page.getByRole("button", { name: "Create experiment" }).click();
    const hypothesis = page.getByLabel("Hypothesis");
    await expect(hypothesis).toBeVisible({ timeout: 20_000 });
    await hypothesis.fill("If we show which skin types the serum suits beside Add to Bag, then more shoppers will add it to their bag because they stop doubting it suits them.");
    await expect(page.getByLabel("Skin & Co. product page, original version")).toBeVisible();
    await expect(page.getByLabel("Skin & Co. product page, improved version")).toBeVisible();
    await page.getByRole("radio", { name: "Add-to-cart rate" }).check();
    await page.getByRole("button", { name: "Approve experiment" }).click();
    await expect(page.getByText("Experiment approved")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("they stop doubting it suits them")).toBeVisible();
    await expectPlainCopy(page);

    // 7. Seeded simulated results only; the new experiment waits for results.
    await page.getByRole("button", { name: "Next" }).click();
    await expectStage(page, 7);
    const yours = page.getByTestId("tour-your-experiment");
    await expect(yours).toContainText("Show delivery costs earlier");
    await expect(yours).toContainText("Waiting for results");
    await expect(yours).not.toContainText("percentage points");
    const past = page.locator("article");
    await expect(past).toHaveCount(3);
    await expect(past.filter({ hasText: "Positive" })).toHaveCount(1);
    await expect(past.filter({ hasText: "Negative" })).toHaveCount(1);
    await expect(past.filter({ hasText: "Inconclusive" })).toHaveCount(1);
    for (const card of await past.all()) await expect(card).toContainText("Simulated");
    await expect(page.getByText("Simulated results for the fictional Skin & Co. store").first()).toBeVisible();
    await expectPlainCopy(page);

    // Exit to app from stage 7 opens the experiments list, which has the new experiment.
    await page.getByRole("link", { name: "Exit to app" }).click();
    await expect(page).toHaveURL(/\/app\/websites\/[^/]+\/experiments$/);
    const created = page.getByRole("link", { name: /Show delivery costs earlier/ });
    await expect(created).toBeVisible({ timeout: 20_000 });
    await expect(created).toContainText("Approved");
    await expect(created).toContainText("Waiting for results");

    // The same experiment through the app's own Opportunities -> Experiments navigation.
    await page.goto("/app/opportunities");
    await expect(page.getByRole("heading", { name: "What to fix first" })).toBeVisible({ timeout: 20_000 });
    await page.getByRole("link", { name: "Experiments" }).first().click();
    await expect(page.getByRole("link", { name: /Show delivery costs earlier/ })).toBeVisible();

    // Back in the tour: it resumes on 7. Stage 8 has the closing copy; Restart keeps the data.
    await page.goto("/tour");
    await expectStage(page, 7);
    await page.getByRole("button", { name: "Next" }).click();
    await expectStage(page, 8);
    await expect(page.getByText("You've seen how First Five works. Now explore it yourself.")).toBeVisible();
    await expect(page.getByText("Open the full application and try the features, explore customer journeys or create your own experiments.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore the actual app" })).toHaveAttribute("href", "/app");
    await expectPlainCopy(page);
    await page.getByRole("button", { name: "Restart guided tour" }).click();
    await expectStage(page, 1);
    await stageList.getByRole("button", { name: `Stage 6: ${STAGES[5]}` }).click();
    await expectStage(page, 6);
    await expect(page.getByText("Experiment approved")).toBeVisible({ timeout: 20_000 });

    // Exit to app maps each stage to its screen.
    await stageList.getByRole("button", { name: `Stage 2: ${STAGES[1]}` }).click();
    await expectStage(page, 2);
    await page.getByRole("link", { name: "Exit to app" }).click();
    await expect(page).toHaveURL(/\/app\/websites\/[^/]+\/acquisition$/);
    await page.goto("/tour");
    await expectStage(page, 2);
    await stageList.getByRole("button", { name: `Stage 4: ${STAGES[3]}` }).click();
    await page.getByRole("link", { name: "Exit to app" }).click();
    await expect(page).toHaveURL(/\/app\/reports\/[^/]+$/);
  });

  test.describe("on a 375px phone", () => {
    test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

    test("every stage is reachable with no sideways scrolling", async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto("/tour");
      await expectStage(page, 1);
      for (let n = 1; n <= 8; n++) {
        if (n > 1) {
          await page.getByRole("button", { name: "Next" }).click();
          await expectStage(page, n);
        }
        // Let the stage's data load before measuring.
        // (Spinners read "Loading…"; the info alert on stage 6 is also role=status, so match the text.)
        await expect(page.getByRole("status").filter({ hasText: /^Loading/ })).toHaveCount(0, { timeout: 20_000 });
        await expectNoHorizontalScroll(page);
        await expect(page.getByRole("link", { name: "Exit to app" })).toBeInViewport();
        await expect(page.getByRole("button", { name: "Previous" })).toBeVisible();
        await expect(page.getByRole("button", { name: `Stage ${n}: ${STAGES[n - 1]}` })).toHaveAttribute("aria-current", "step");
      }
      await expect(page.getByRole("link", { name: "Explore the actual app" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Restart guided tour" })).toBeVisible();
    });
  });
});
