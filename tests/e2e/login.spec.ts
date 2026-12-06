import { expect, test } from "@playwright/test";

// The e2e account must exist: npm run user:create -- "$E2E_EMAIL" "$E2E_PASSWORD"
const email = process.env.E2E_EMAIL ?? "e2e@example.test";
const password = process.env.E2E_PASSWORD ?? "";

test("the sign-in page loads (liveness probe)", async ({ request }) => {
  expect((await request.get("/login")).status()).toBe(200);
});

test("anonymous visitors are sent to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
});

test("a wrong password shows one generic error", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("p.field-error")).toBeVisible();
});

test("a signed-in user reaches home and can disconnect", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Reps tracker" })).toBeVisible();
  await page.getByRole("button", { name: "Disconnect" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("public sign-up is closed", async ({ request }) => {
  const response = await request.post("/api/auth/sign-up/email", {
    data: { email: "new.person@example.test", password: "a-long-password-123", name: "New Person" },
  });
  expect(response.ok()).toBe(false);
});
