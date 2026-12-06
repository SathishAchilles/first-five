import { expect, test } from "@playwright/test";

test.describe("judges page", () => {
  test("shows the headline and three ways in", async ({ page }) => {
    await page.goto("/judges");
    await expect(page.getByRole("heading", { level: 1, name: "See what First Five can do." })).toBeVisible();
    await expect(page.getByText("Take a guided tour or explore the product yourself. No account or setup needed.")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Watch the product demo", "Take the guided tour", "Explore the actual product"]);
    await expect(page.getByText("about three to five minutes")).toBeVisible();
    await expect(page.getByRole("link", { name: "Start the guided tour" })).toHaveAttribute("href", "/tour");
    await expect(page.getByRole("link", { name: "Open the app" })).toHaveAttribute("href", "/app");
    const text = await page.locator("body").innerText();
    expect(text).not.toContain("—");
  });

  // The default build embeds the product video. The "Video coming soon" path only shows when the URL is empty, which no default build does.
  test("the product demo is embedded without autoplay, with a YouTube link", async ({ page }) => {
    await page.goto("/judges");
    const video = page.locator("#video");
    const frame = video.locator("iframe");
    await expect(frame).toHaveAttribute("title", "First Five product demo");
    const src = (await frame.getAttribute("src")) ?? "";
    expect(src).toContain("youtube-nocookie.com/embed/oRaEJBMUy5I");
    expect(src).not.toMatch(/autoplay=1/);
    expect(await frame.getAttribute("allow")).not.toContain("autoplay");
    await expect(video.getByText("Video coming soon")).toHaveCount(0);
    await expect(video.getByRole("link", { name: "Watch on YouTube" })).toHaveAttribute("href", "https://youtu.be/oRaEJBMUy5I");
  });

  test("the For judges link opens the page", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "For judges" }).first().click();
    await expect(page).toHaveURL(/\/judges$/);
  });
});
