import { expect, test } from "@playwright/test";
import { login, password } from "./helpers";

test("config templates: create, add exercise, reorder, change set count", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await login(page);
  await page.goto("/config/templates");
  const name = `T${Date.now() % 100000}`;
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Create template" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Session ${name}` })).toBeVisible();

  const add = async (title: string) => {
    await page.getByLabel("Exercise to add").selectOption({ label: title });
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByLabel(`Sets for ${title}`)).toBeVisible();
  };
  await add("Leg curl");
  await add("Pompes");
  const rows = page.locator(".template-row-title");
  await expect(rows).toHaveText(["Leg curl", "Pompes"]);

  await page.getByRole("button", { name: "Move Pompes up" }).click();
  await expect(rows).toHaveText(["Pompes", "Leg curl"]);

  await page.getByLabel("Sets for Pompes").fill("5");
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST"),
    page.locator("form", { has: page.getByLabel("Sets for Pompes") }).getByRole("button", { name: "Set" }).click(),
  ]);
  await page.reload();
  await expect(page.getByLabel("Sets for Pompes")).toHaveValue("5");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.getByRole("button", { name: "Remove Leg curl" }).click();
  await expect(rows).toHaveText(["Pompes"]);
});
