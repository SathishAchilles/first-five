import { expect, test } from "@playwright/test";
import { e2eCode, signUp } from "./helpers";

const SECTION_HEADLINES = [
  "Turn more visitors into paying customers.",
  "You're bringing customers to your store. Why are they leaving?",
  "Meet First Five.",
  "From their first click to their final purchase.",
  "See what your customers do. Understand why they do it.",
  "One customer's problem might be a problem for hundreds of others.",
  "You don't need to fix everything. Just the things that matter most.",
  "Found a problem? Now let's fix it.",
  "Don't guess if it worked. Find out.",
  "Your customers keep changing. Your store should keep getting better.",
  "What could a few more customers mean for your business?",
  "Don't just track conversions. Optimise them.",
];

test("landing page: new positioning, sections in order, honest labels, no login in the nav", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?utm_source=e2e");
  await expect(page).toHaveTitle(/conversion optimisation for ecommerce/i);
  const headings = await page.locator("main h1, main h2").allTextContents();
  const order = SECTION_HEADLINES.map((h) => headings.findIndex((x) => x.trim() === h));
  expect(order.every((n) => n >= 0), JSON.stringify(headings)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  // Navigation: no login or registration; builder sign-in lives in the footer.
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "How it works" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Product" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "For judges" })).toHaveAttribute("href", "/judges");
  await expect(page.getByRole("banner").getByRole("link", { name: /sign in|log in|sign up|register|get access/i })).toHaveCount(0);
  await expect(page.getByRole("banner").getByRole("link", { name: "Try First Five" })).toHaveAttribute("href", "/app");
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Builder sign in" })).toHaveAttribute("href", "/login");
  // CTAs
  await expect(page.getByRole("link", { name: /Explore First Five/ })).toHaveAttribute("href", "/app");
  await expect(page.getByRole("link", { name: "Watch how it works" })).toHaveAttribute("href", /^\/(tour|judges#video)$/);
  await expect(page.getByText("No sign-up needed. Try it for yourself.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Take the guided tour/ })).toHaveAttribute("href", "/tour");
  // Honest labels
  await expect(page.getByText("An example store with a 2% conversion rate.")).toBeVisible();
  await expect(page.getByText(/Simulated results for the fictional Skin & Co\. store/).first()).toBeVisible();
  await expect(page.getByText(/Direct connections to Meta Ads and Google Ads\. They aren't connected yet\./)).toBeVisible();
  // Copy rules
  const text = await page.locator("main").innerText();
  expect(text).not.toContain("\u2014");
  expect(text).not.toMatch(/TODO|lorem|placeholder/i);
  expect(errors).toEqual([]);
});

test("revenue calculator matches the worked example and rejects bad input", async ({ page }) => {
  await page.goto("/#calculator");
  const calc = page.locator("#calculator");
  await calc.getByLabel("Monthly website visitors").fill("50000");
  await calc.getByLabel("Current conversion rate").fill("2");
  await calc.getByLabel("Average order value").fill("1200");
  await calc.getByLabel("Assumed improvement").fill("10");
  await expect(calc).toContainText("1,000");
  await expect(calc).toContainText("₹12,00,000");
  await expect(calc).toContainText("2.2%");
  await expect(calc).toContainText("+0.2 percentage points");
  await expect(calc).toContainText("+100");
  await expect(calc).toContainText("+₹1,20,000");
  await expect(calc).toContainText("₹13,20,000");
  await expect(calc).toContainText("This is an illustrative estimate based on your inputs, assuming the same traffic and average order value. Results are not guaranteed.");
  await calc.getByLabel("Current conversion rate").fill("120");
  await expect(calc.getByRole("alert")).toContainText("between 0 and 100");
  await expect(calc).not.toContainText("NaN");
});

test("demonstrations have working step controls and show end states under reduced motion", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/#differentiation");
  const section = page.locator("#differentiation");
  await expect(section.getByText("The customer is interested in the product but isn't sure whether it's right for their skin.")).toBeVisible();
  await expect(section.getByText("Step 6 of 6")).toBeVisible();
  await section.getByRole("button", { name: "Previous step" }).click();
  await expect(section.getByText("Step 5 of 6")).toBeVisible();
  await section.getByRole("button", { name: "Replay" }).click();
  await expect(section.getByText("Step 1 of 6")).toBeVisible();
  await section.getByRole("button", { name: "Next step" }).click();
  await expect(section.getByText("Step 2 of 6")).toBeVisible();
  await ctx.close();
});

test("waitlist: validates, stores, confirms only after the server does, and grants no access", async ({ page, context }) => {
  await page.goto("/waitlist");
  await expect(page.getByRole("heading", { name: "Be first to know." })).toBeVisible();
  await page.getByRole("button", { name: "Join waitlist" }).click();
  await expect(page.getByText("Please enter your name").first()).toBeVisible();
  await page.getByLabel("Your name").fill("E2E Lead");
  await page.getByLabel("Email address").fill(`lead-${Date.now()}@example.com`);
  await page.getByRole("button", { name: "Join waitlist" }).click();
  await expect(page.getByRole("heading", { name: "You're on the list!" })).toBeVisible();
  // Opening the confirmation URL directly (new tab, no submission) never shows success.
  const fresh = await context.newPage();
  await fresh.goto("/waitlist/success");
  await expect(fresh).toHaveURL(/\/waitlist$/);
  await expect(fresh.getByRole("heading", { name: "Be first to know." })).toBeVisible();
});

test("paid path: offer page is truthful while checkout is not enabled", async ({ page }) => {
  await page.goto("/access");
  await expect(page.getByRole("heading", { name: "One complete study. ₹99." })).toBeVisible();
  await expect(page.getByText("Paid access isn't available yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with ₹99 access" })).toBeDisabled();
  // Registered without entitlement → access choices, not the workspace.
  await signUp(page, { code: false, next: "/checkout" });
  await expect(page).toHaveURL(/\/checkout/);
  await expect(page.getByText("No payment can be taken", { exact: false })).toBeVisible();
  await page.goto("/app/websites");
  await expect(page).toHaveURL(/\/access/);
  await page.goto("/payment/status?order=00000000-0000-4000-8000-000000000000");
  await expect(page.getByText("We couldn't find that payment")).toBeVisible();
});

test("judge path: account → invitation code → workspace", async ({ page }) => {
  await page.goto("/access");
  await page.getByRole("link", { name: "Have an invitation code?" }).click();
  await page.getByRole("link", { name: "Create an account" }).click();
  await signUp(page, { code: false, next: "/redeem" });
  await expect(page).toHaveURL(/\/redeem/);
  await page.getByLabel("Invitation code").fill("FF-0000-0000-0000-0000");
  await page.getByRole("button", { name: "Unlock access" }).click();
  await expect(page.getByText("That code isn't valid.")).toBeVisible();
  await page.getByLabel("Invitation code").fill(e2eCode());
  await page.getByRole("button", { name: "Unlock access" }).click();
  await expect(page.getByText("Access unlocked.")).toBeVisible();
  await page.getByRole("button", { name: /Go to your workspace/ }).click();
  await expect(page.getByRole("heading", { name: "Let's start with your website." })).toBeVisible();
  await page.goto("/app/settings");
  await expect(page.getByText("1 unused of 1")).toBeVisible();
});
