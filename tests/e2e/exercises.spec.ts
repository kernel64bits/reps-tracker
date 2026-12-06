import { expect, test } from "@playwright/test";
import { login, password } from "./helpers";

test("config exercises: create, error, edit, archive; fits 375px", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await login(page);
  await page.goto("/config/exercises/new");

  await page.getByLabel("Min reps").fill("10");
  await page.getByLabel("Max reps").fill("8");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Title is required.")).toBeVisible();
  await expect(page.getByText("Max reps must be at least min reps.")).toBeVisible();

  const title = `E2E curl ${Date.now()}`;
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Max reps").fill("12");
  await page.getByRole("button", { name: "Save" }).click();
  const item = page.locator("li", { hasText: title });
  await expect(item).toContainText("10-12 reps");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await item.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Max reps").fill("15");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(item).toContainText("10-15 reps");

  await item.getByRole("button", { name: "Archive" }).click();
  await expect(item).toHaveCount(0);
  await page.getByRole("link", { name: "Show archived" }).click();
  await expect(item).toContainText("Archived");
});
