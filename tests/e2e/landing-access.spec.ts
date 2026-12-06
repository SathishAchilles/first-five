import { expect, test } from "@playwright/test";
import { e2eCode, signUp } from "./helpers";

const SECTION_HEADLINES = [
  "Getting visitors is hard enough. Figuring out why they don't buy shouldn't be.",
  "Three shoppers. Same store. Different reasons for leaving.",
  "You have the data. But what should you change?",
  "One system to understand, improve and test.",
  "Don't guess what shoppers need. Find out.",
  "Not every problem needs a new website.",
  "Different shoppers. More relevant shopping experiences.",
  "A better-looking page doesn't always mean better results.",
  "What could a small improvement mean for your store?",
  "Everything you need to keep improving your store.",
  "Explore First Five for yourself.",
];

test("landing page: sections in order, nav and links, honest labels, no access gates", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/?utm_source=e2e");
  await expect(page).toHaveTitle(/First Five/);
  await expect(page.locator("main h1")).toContainText("Find out why shoppers don't buy.");
  await expect(page.locator("main h1")).toContainText("Fix what gets in their way.");
  const headings = (await page.locator("main h2").allTextContents()).map((h) => h.trim());
  const order = SECTION_HEADLINES.map((h) => headings.indexOf(h));
  expect(order.every((n) => n >= 0), JSON.stringify(headings)).toBe(true);
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  await expect(page.locator("#final-title")).toContainText("Understand your shoppers.");
  for (const id of ["how", "product", "calculator", "variations"]) await expect(page.locator(`#${id}`)).toHaveCount(1);
  // Navigation
  const nav = page.getByRole("navigation", { name: "Main" });
  await expect(nav.getByRole("link", { name: "How it works" })).toHaveAttribute("href", "#how");
  await expect(nav.getByRole("link", { name: "Product" })).toHaveAttribute("href", "#product");
  await expect(nav.getByRole("link", { name: "For judges" })).toHaveAttribute("href", "/judge");
  const banner = page.getByRole("banner");
  await expect(banner.getByRole("link", { name: "Explore First Five" })).toHaveAttribute("href", "/app");
  await expect(banner.getByRole("link", { name: /sign in|log in|sign up|register|get access|waitlist/i })).toHaveCount(0);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: /sign in|waitlist/i })).toHaveCount(0);
  // CTAs and links
  const hero = page.locator("section").first();
  await expect(hero.getByRole("link", { name: "Explore First Five" })).toHaveAttribute("href", "/app");
  await expect(hero.getByRole("link", { name: "See how it works" })).toHaveAttribute("href", "#how");
  const explore = page.locator("#explore");
  await expect(explore.getByRole("link", { name: /Start guided walkthrough/ })).toHaveAttribute("href", "/judge");
  await expect(explore.getByRole("link", { name: "Explore the product" })).toHaveAttribute("href", "/app");
  await expect(explore.getByRole("link", { name: /Pitch deck/ })).toHaveAttribute("href", /drive\.google\.com/);
  await expect(explore.getByRole("link", { name: /Product video/ })).toHaveAttribute("href", "https://youtu.be/oRaEJBMUy5I");
  const caps = page.locator("#capabilities");
  for (const href of ["/app/acquisition", "/app/journeys", "/app/feedback", "/app/opportunities", "/app/experiments"]) await expect(caps.locator(`a[href="${href}"]`).first()).toBeVisible();
  // Research is sourced; results are labelled simulated once
  await expect(page.locator("#problem a[href^='https://community.shopify.com']").first()).toBeVisible();
  await expect(page.locator("#problem a[href='https://baymard.com/lists/cart-abandonment-rate']")).toBeVisible();
  await expect(page.locator("#test").getByText("Simulated", { exact: true })).toBeVisible();
  await expect(page.locator("#test")).toContainText("2.4%");
  await expect(page.locator("#test")).toContainText("3.0%");
  await expect(page.locator("#test")).toContainText("Keep testing. The gap could still be chance.");
  await expect(page.locator("#test")).toContainText("1,000 of 2,000 shoppers per version so far");
  await expect(page.locator("#test")).toContainText("Purchase conversion");
  // Who it's for, and what the AI does
  await expect(hero).toContainText("Built for established online stores that advertise every month, starting with Shopify.");
  await expect(page.locator("#how")).toContainText("First Five's AI");
  await expect(page.locator("#product")).toContainText("asks one optional question on the page");
  await expect(page.locator("#product")).toContainText("sensitive-skin shoppers showed the same pattern");
  // Capabilities: five tiles, website changes and experiments merged
  await expect(caps.getByRole("link")).toHaveCount(5);
  await expect(caps.getByRole("link", { name: /Website changes and experiments/ })).toHaveAttribute("href", "/app/experiments");
  // Copy rules
  const text = await page.locator("main").innerText();
  expect(text).not.toContain("\u2014");
  expect(text).not.toMatch(/TODO|lorem|placeholder|₹|waitlist|Skin & Co/i);
  // Interactive sections
  const shoppers = page.locator("#shoppers");
  for (const name of ["Instagram ad", "Google search"]) await expect(shoppers.getByRole("tab", { name })).toBeVisible();
  await shoppers.getByRole("tab", { name: "Creator video" }).click();
  await expect(shoppers.getByRole("tabpanel")).toContainText("Delivery cost was a surprise");
  const decide = page.locator("#decide");
  await decide.getByRole("tab", { name: /The offer is unsuitable/ }).click();
  await expect(decide.getByRole("tabpanel")).toContainText("Review the offer");
  const variations = page.locator("#variations");
  await variations.getByRole("tab", { name: "Creator video" }).click();
  await expect(variations).toContainText("Free on orders over $40");
  await variations.getByRole("button", { name: /Showing the proposed page/ }).click();
  await expect(variations).not.toContainText("Free on orders over $40");
  expect(errors).toEqual([]);
});

test("calculator uses percentage points, shows the relative equivalent and rejects bad input", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/#calculator");
  const calc = page.locator("#calculator");
  await calc.getByLabel("Monthly visitors").fill("18000");
  await calc.getByLabel("Current purchase rate (%)").fill("2.4");
  await calc.getByLabel("Improvement (percentage points)").fill("0.6");
  await calc.getByLabel("Average order value ($)").fill("34");
  await expect(calc).toContainText("432");
  await expect(calc).toContainText("540");
  await expect(calc).toContainText("+108");
  await expect(calc).toContainText("+$3,672");
  await expect(calc).toContainText("+0.6 percentage points, the same as a 25% relative improvement");
  await expect(calc.getByLabel(/Contribution margin/)).toHaveValue("40");
  await expect(calc).toContainText("Potential additional contribution");
  await expect(calc).toContainText("+$1,469");
  await calc.getByLabel(/Contribution margin/).fill("");
  await expect(calc).not.toContainText("Potential additional contribution");
  await expect(calc).toContainText("doesn't mean this will happen");
  await calc.getByLabel("Current purchase rate (%)").fill("120");
  await expect(calc.getByRole("alert")).toContainText("between 0 and 100");
  await expect(calc).not.toContainText("NaN");
  await ctx.close();
});

test("demonstrations have working step controls and show end states under reduced motion", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  await page.goto("/#product");
  const section = page.locator("#product");
  await expect(section.getByText("Step 8 of 8")).toBeVisible();
  await expect(section).toContainText("9 of 40");
  await expect(section).toContainText("Make verified ingredient information easier to find.");
  await section.getByRole("button", { name: "Previous step" }).click();
  await expect(section.getByText("Step 7 of 8")).toBeVisible();
  await section.getByRole("button", { name: "Replay" }).click();
  await expect(section.getByText("Step 1 of 8")).toBeVisible();
  await section.getByRole("button", { name: "Next step" }).click();
  await expect(section.getByText("Step 2 of 8")).toBeVisible();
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
