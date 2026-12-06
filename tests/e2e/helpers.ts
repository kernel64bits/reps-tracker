import { expect, type Page } from "@playwright/test";

// Needs the e2e account: npm run user:create -- "$E2E_EMAIL" "$E2E_PASSWORD"
export const password = process.env.E2E_PASSWORD ?? "";

export async function login(page: Page) {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/login");
  await page.getByLabel("Login").fill(process.env.E2E_EMAIL ?? "e2e@example.test");
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Reps tracker" })).toBeVisible();
}
