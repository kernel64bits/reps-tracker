import { expect, test } from "@playwright/test";
import { login, password } from "./helpers";

test("session: start, warmup, start workout, log sets, finish, see it in history; fits 375px", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await login(page);

  // A previous run may have left a session open.
  if (await page.getByRole("link", { name: "Resume session" }).count()) {
    await page.getByRole("link", { name: "Resume session" }).click();
    await expect(page.getByRole("timer")).toBeVisible();
    if (await page.getByRole("button", { name: "Start workout" }).count()) {
      await page.getByRole("button", { name: "Start workout" }).click();
      await expect(page.getByRole("timer", { name: "Workout time" })).toBeVisible();
    }
    await page.getByRole("button", { name: "Finish session" }).click();
    await expect(page.getByText("Total")).toBeVisible();
    await page.goto("/");
  }

  // Only the suggested card is open; expand B when it is not the suggested one.
  const start = page.getByRole("button", { name: "Start session B" });
  if (!(await start.isVisible())) await page.locator("summary", { has: page.getByRole("heading", { name: "B", exact: true }) }).click();
  await start.click();
  await expect(page.getByRole("timer", { name: "Warmup time" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("timer", { name: "Warmup time" })).toBeVisible();
  await page.getByRole("button", { name: "Start workout" }).click();
  await expect(page.getByRole("timer", { name: "Workout time" })).toBeVisible();
  await expect(page.getByText("Exercise 1/7 · Set 1/3")).toBeVisible();

  // First exercise: type the weight, step the reps, validate; set 2 carries the values forward.
  await page.getByLabel("Weight (kg)", { exact: true }).fill("100");
  await page.getByLabel("Increase Reps").click();
  const reps = await page.getByLabel("Reps", { exact: true }).inputValue();
  await page.getByRole("button", { name: "Validate set" }).click();
  await expect(page.getByText("Exercise 1/7 · Set 2/3")).toBeVisible();
  await expect(page.getByLabel("Reps", { exact: true })).toHaveValue(reps);
  await expect(page.getByLabel("Weight (kg)", { exact: true })).toHaveValue("100");
  await expect(page.getByRole("button", { name: "Set 1 done" })).toBeVisible();
  await page.getByLabel("Note for this exercise (optional)").fill("e2e note");
  await page.getByRole("button", { name: "Validate set" }).click();
  await expect(page.getByText("Exercise 1/7 · Set 3/3")).toBeVisible();
  await page.getByRole("button", { name: "Validate set" }).click();
  await expect(page.getByText("Exercise 2/7 · Set 1/3")).toBeVisible();
  await expect(page.locator(".recap[role=status]")).toContainText("reps");
  await page.waitForTimeout(500); // the popup does not close by itself
  await expect(page.locator(".recap[role=status]")).toBeVisible();
  await page.getByRole("button", { name: "Close recap" }).click({ position: { x: 5, y: 5 } });
  await expect(page.locator(".recap[role=status]")).toHaveCount(0);
  await page.getByRole("button", { name: /^1\. Presse/ }).click();

  // Reload keeps the logged sets.
  await page.reload();
  await expect(page.getByText("Exercise 2/7 · Set 1/3")).toBeVisible();
  await page.getByRole("button", { name: /^1\. Presse/ }).click();
  await expect(page.getByRole("button", { name: "Set 2 done" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const box = await page.getByRole("button", { name: /Validate set|Update set/ }).boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(44);

  // Config stays reachable mid-session.
  await page.goto("/config");
  await expect(page.getByRole("heading", { name: "Config" })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Resume session" })).toBeVisible();

  await page.getByRole("link", { name: "Resume session" }).click();
  await page.getByRole("button", { name: "Finish session" }).click();

  // History detail: timings, sets, note; correct a set.
  await expect(page.getByRole("heading", { name: "Session B" })).toBeVisible();
  await expect(page.getByText(/Total .* warmup .* workout/)).toBeVisible();
  await expect(page.getByLabel(/^Presse.* note$/)).toHaveValue("e2e note");
  const firstReps = page.getByLabel(/Presse.* set 1 reps/);
  await firstReps.fill("7");
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST"),
    page.getByRole("button", { name: /Save Presse.* set 1/ }).click(),
  ]);
  await page.reload();
  await expect(page.getByLabel(/Presse.* set 1 reps/)).toHaveValue("7");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Streak celebration: shown once for ?streak=N, then the param is dropped.
  await page.goto(`${new URL(page.url()).pathname}?streak=3`);
  await expect(page.getByText("Week complete!")).toBeVisible();
  await expect(page.getByText("3 weeks in a row")).toBeVisible();
  await expect(page).not.toHaveURL(/streak=/);
  await page.getByRole("button", { name: "Close celebration" }).click({ position: { x: 5, y: 5 } });
  await expect(page.getByText("Week complete!")).toHaveCount(0);

  await page.goto("/history");
  await expect(page.locator("main li").first()).toContainText("Session B");
  await expect(page.locator("main li").first()).toContainText("Finished");
});
