import { expect, test } from "@playwright/test";
import { login, password } from "./helpers";

test("stats: streak, period switch and charts; fits 375px", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await login(page);
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Stats" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Stats" })).toBeVisible();
  await expect(page.getByText("every session done once a week")).toBeVisible();
  await expect(page.getByRole("list", { name: "Last 12 weeks" }).getByRole("listitem")).toHaveCount(12);

  // Default is 30 days; every period renders both charts.
  await expect(page.getByRole("link", { name: "30 days" })).toHaveAttribute("aria-current", "page");
  for (const period of ["7 days", "3 months", "1 year"]) {
    await page.getByRole("link", { name: period }).click();
    await expect(page.getByRole("link", { name: period })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Sessions" })).toBeVisible();
    await expect(page.locator(".recharts-responsive-container")).toHaveCount(2);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
