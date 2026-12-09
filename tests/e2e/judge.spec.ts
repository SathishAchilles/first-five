import { expect, test, type Page } from "@playwright/test";

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  return errors;
}

async function expectNoSideways(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "page should not scroll sideways").toBeLessThanOrEqual(0);
}

/** The end-of-visit question: a centred dialog fully inside the viewport, page scroll locked. */
async function expectQuestionInView(page: Page) {
  const dialog = page.getByRole("dialog", { name: "Was there anything you couldn't find about this product?" });
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  const vp = page.viewportSize()!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
  expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
  return dialog;
}

async function plainCopy(page: Page) {
  const text = await page.locator("body").innerText();
  expect(text, "no em dashes").not.toContain("—");
}

test.describe("For judges entry page", () => {
  test("one screen: demo, product and submission materials", async ({ page }) => {
    const errors = watchErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/judge");
    await expect(page.getByRole("heading", { level: 1, name: "Experience First Five." })).toBeVisible();
    await expect(page.getByText("More sales. Less guesswork.")).toBeVisible();
    await expect(page.getByText("See how one shopper's feedback can change an online store.")).toBeVisible();
    await expect(page.getByText("No login required.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Start interactive demo" })).toHaveAttribute("href", "/tour");
    await expect(page.getByRole("link", { name: "Open First Five" })).toHaveAttribute("href", "/app");
    const materials = page.getByRole("navigation", { name: "Submission materials" });
    await expect(materials.getByRole("link", { name: /Pitch deck/ })).toHaveAttribute("href", /drive\.google\.com/);
    await expect(materials.getByRole("link", { name: /Product video/ })).toHaveAttribute("href", /youtu\.be/);
    await expect(materials.getByRole("link", { name: /Source code/ })).toHaveAttribute("href", /github\.com\/SathishAchilles\/first-five/);
    await expect(page.getByText("Hasmitha Rangaswamy & Sathish Babu")).toBeVisible();
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(height, "fits about one desktop screen").toBeLessThanOrEqual(1000);
    await plainCopy(page);
    expect(errors).toEqual([]);
  });

  test("/judges redirects to /judge", async ({ page }) => {
    await page.goto("/judges");
    await expect(page).toHaveURL(/\/judge$/);
  });
});

test.describe("Guided demo", () => {
  test("ingredient feedback: real events, owner view, improvement and return to the improved store", async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto("/judge");
    await page.getByRole("link", { name: "Start interactive demo" }).click();
    await expect(page.getByRole("heading", { name: "Find a fragrance-free moisturiser for sensitive skin." })).toBeVisible();
    await expect(page.getByText("Explore this online store as you normally would.")).toBeVisible();

    // Act 1: shop. A repeat look at the ingredients brings the optional question.
    await page.getByRole("button", { name: "Ingredients" }).click();
    await expect(page.getByText(/Key ingredients: Ceramides/)).toBeVisible();
    await page.getByRole("button", { name: "Reviews" }).click();
    await page.getByRole("button", { name: "Ingredients" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Is it fragrance-free?" }).click();
    await expect(page.getByText("Thanks. That helps the store.")).toBeVisible();
    // Already answered, so leaving goes straight to the owner's view.
    await page.getByRole("button", { name: "Continue without buying" }).click();

    // Act 2: only what this visitor actually did and said.
    await expect(page.getByRole("heading", { name: "Now, see your visit through the store owner's eyes." })).toBeVisible();
    const did = page.getByRole("region", { name: "What you did" });
    await expect(did).toContainText("Viewed the Daily Barrier Moisturiser page");
    await expect(did).toContainText("Opened the ingredients");
    await expect(did).toContainText("Opened the reviews");
    await expect(did).toContainText("Opened the ingredients again");
    await expect(did).toContainText("Chose not to buy");
    await expect(did).not.toContainText("delivery");
    await expect(page.getByRole("region", { name: "What you said" })).toContainText("“Is it fragrance-free?”");
    const learned = page.getByRole("region", { name: "What First Five learned" });
    await expect(learned).toContainText("Make the verified ingredient list easier to find");
    await expect(learned).toContainText("One shopper is a useful signal, not proof.");
    await plainCopy(page);

    // Act 3: compare, then shop the improved page.
    await page.getByRole("button", { name: "Review recommended improvement" }).click();
    await page.getByRole("button", { name: "Original page", exact: true }).click();
    await page.getByRole("button", { name: "Improved page", exact: true }).click();
    await page.getByRole("button", { name: "Shop the improved page" }).click();
    await expect(page.getByText("Fragrance-free", { exact: true })).toBeVisible();
    await expect(page.getByText("Full ingredient list")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Your feedback informed a better shopping experience." })).toBeVisible();
    await expect(page.getByText("The next step is to test whether the change helps more shoppers.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Explore the product" }).last()).toHaveAttribute("href", "/app");
    await expectNoSideways(page);

    await page.getByRole("button", { name: "Restart walkthrough" }).click();
    await expect(page.getByRole("heading", { name: "Find a fragrance-free moisturiser for sensitive skin." })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("delivery feedback leads to the delivery change", async ({ page }) => {
    await page.goto("/tour");
    await page.getByRole("button", { name: "Delivery" }).click();
    await page.getByRole("button", { name: "Continue without buying" }).click();
    const dialog = await expectQuestionInView(page);
    await dialog.getByLabel("Your answer").fill("How much is shipping?");
    await dialog.getByRole("button", { name: "Submit feedback" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("");
    await expect(page.getByRole("region", { name: "What you did" })).toContainText("Opened delivery information");
    await expect(page.getByRole("region", { name: "What you said" })).toContainText("“How much is shipping?”");
    await expect(page.getByRole("region", { name: "What First Five learned" })).toContainText("Show the delivery cost");
    await page.getByRole("button", { name: "Review recommended improvement" }).click();
    await page.getByRole("button", { name: "Shop the improved page" }).click();
    await expect(page.getByText("Delivery $6. Free on orders over $40.")).toBeVisible();
  });

  test("add to cart on a phone: the question is in view, feedback leads to the improved store", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tour");
    await page.getByRole("button", { name: "Ingredients" }).click();
    await page.getByRole("button", { name: "Add to cart" }).scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByText("Cart (1)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Added to cart" })).toBeDisabled();
    const dialog = await expectQuestionInView(page);
    await dialog.getByRole("button", { name: "Full ingredient list" }).click();
    await expect(page.getByRole("heading", { name: "Now, see your visit through the store owner's eyes." })).toBeInViewport();
    const did = page.getByRole("region", { name: "What you did" });
    await expect(did).toContainText("Added it to the cart");
    await expect(did).not.toContainText(/bought|purchase/i);
    await expect(page.getByRole("region", { name: "What First Five learned" })).toContainText("Make the verified ingredient list easier to find");
    await page.getByRole("button", { name: "Review recommended improvement" }).click();
    await page.getByRole("button", { name: "Shop the improved page" }).click();
    await expect(page.getByText("Full ingredient list", { exact: true })).toBeVisible();
    await expectNoSideways(page);

    // Restart after completion clears the cart, the visit and the answer.
    await page.getByRole("button", { name: "Restart walkthrough" }).click();
    await expect(page.getByText("Cart (0)")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to cart" })).toBeEnabled();
    await page.getByRole("button", { name: "Continue without buying" }).click();
    await (await expectQuestionInView(page)).getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("region", { name: "What you did" })).not.toContainText("Added it to the cart");
    await expect(page.getByRole("region", { name: "What you said" })).toContainText("You skipped the question.");
  });

  test("restart midway clears the cart, open sections and the pending question", async ({ page }) => {
    await page.goto("/tour");
    await page.getByRole("button", { name: "Ingredients" }).click();
    await page.getByRole("button", { name: "Reviews" }).click(); // schedules the question
    await page.getByRole("button", { name: "Restart the walkthrough" }).click();
    await page.waitForTimeout(2000);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Reviews" })).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Restart the walkthrough" }).click();
    await expect(page.getByText("Cart (0)")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Find a fragrance-free moisturiser for sensitive skin." })).toBeVisible();
  });

  test("skipping after adding to cart gives an honest 'keep investigating' result, on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tour");
    await page.getByRole("button", { name: "Add to cart" }).click();
    await (await expectQuestionInView(page)).getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("region", { name: "What you did" })).toContainText("Added it to the cart");
    await expect(page.getByRole("region", { name: "What you said" })).toContainText("You skipped the question.");
    await expect(page.getByRole("region", { name: "What First Five learned" })).toContainText("Not enough evidence from this visit");
    await expect(page.getByRole("button", { name: "Review recommended improvement" })).toHaveCount(0);
    await expectNoSideways(page);
    await page.getByRole("link", { name: "Explore the product" }).last().click();
    await expect(page.getByText("Sample store. All data is fictional.").first()).toBeVisible({ timeout: 20_000 });
  });
});
