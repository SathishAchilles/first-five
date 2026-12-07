import { expect, test } from "@playwright/test";
import { e2eCode, signUp } from "./helpers";

const SECTION_HEADLINES = ["More sales.", "Getting traffic is hard enough.", "From guesswork to better decisions.", "See the difference for yourself."];

test("landing page: four sections, exact copy, every demo CTA opens the guided demo, no gates", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  const headings = await page.locator("main h1, main h2").allInnerTexts();
  expect(headings.map((h) => h.split("\n")[0]!.trim())).toEqual(SECTION_HEADLINES);
  await expect(page.getByText("First Five finds out why shoppers aren't buying, creates the right improvements and tests what works.")).toBeVisible();
  await expect(page.getByText("No signup needed to explore.")).toBeVisible();
  await expect(page.getByText("I am not sure what else I can do or what the reason is.", { exact: false })).toBeVisible();
  await expect(page.locator("a[href*='community.shopify.com/t/why-am-i-getting-traffic-but-no-sales']").first()).toBeVisible();
  for (const t of ["Find out why", "Make the change", "Test what works"]) await expect(page.getByRole("heading", { name: t })).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Main" }).first();
  for (const name of ["How it works", "Product", "For judges"]) await expect(nav.getByRole("link", { name })).toBeVisible();
  const ctas = page.getByRole("link", { name: "See it in action" });
  expect(await ctas.count()).toBeGreaterThanOrEqual(3);
  for (const href of await ctas.evaluateAll((els) => els.map((e) => e.getAttribute("href")))) expect(href).toBe("/tour");

  const body = await page.locator("body").innerText();
  expect(body).not.toContain("—");
  expect(body).not.toMatch(/calculator|waitlist|pricing|FAQ|invitation code/i);
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "For judges" })).toBeVisible();
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Privacy" })).toBeVisible();

  await page.getByRole("link", { name: "See it in action" }).first().click();
  await expect(page).toHaveURL(/\/tour$/);
  await expect(page.getByRole("heading", { name: "Find a fragrance-free moisturiser for sensitive skin." })).toBeVisible();
  expect(errors).toEqual([]);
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
