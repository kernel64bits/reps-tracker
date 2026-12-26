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

// Same file as the test above: both need the single open session, and files run in parallel workers.
test("per-hand exercise: type one dumbbell, the total is stored and shown in history", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await login(page);
  await page.goto("/config");

  // Own session with one dumbbell exercise (2 sets), so the test does not depend on seeded data.
  const name = `H${Date.now() % 100000}`;
  await page.getByLabel("Name").last().fill(name);
  await page.getByRole("button", { name: "Create session" }).click();
  const session = page.locator("details.config-item", { hasText: `Session ${name}` }).first();
  await session.getByLabel(`New exercise in session ${name}`).fill("Curl haltères");
  await session.getByRole("button", { name: "Add", exact: true }).click();
  const curl = session.locator(".config-sublist details", { hasText: "Curl haltères" });
  await curl.getByLabel("Sets in this session").fill("2");
  await curl.getByLabel(/Weight per hand/).check();
  // Exclusive with bodyweight and assisted; the increment is per dumbbell.
  await expect(curl.getByLabel("Bodyweight exercise")).toBeDisabled();
  await expect(curl.getByLabel(/^Assisted exercise/)).toBeDisabled();
  await expect(curl.getByLabel("Weight increment per hand (kg)")).toBeVisible();
  await curl.getByRole("button", { name: "Save" }).click();
  await expect(curl).toContainText("per hand");

  // A previous run may have left a session open.
  await page.goto("/");
  if (await page.getByRole("link", { name: "Resume session" }).count()) {
    await page.getByRole("link", { name: "Resume session" }).click();
    if (await page.getByRole("button", { name: "Start workout" }).count()) await page.getByRole("button", { name: "Start workout" }).click();
    await page.getByRole("button", { name: "Finish session" }).click();
    await expect(page.getByText("Total")).toBeVisible();
    await page.goto("/");
  }
  const start = page.getByRole("button", { name: `Start session ${name}` });
  if (!(await start.isVisible())) await page.locator("summary", { has: page.getByRole("heading", { name, exact: true }) }).click();
  await start.click();
  await page.getByRole("button", { name: "Start workout" }).click();
  await expect(page.getByText("Exercise 1/1 · Set 1/2")).toBeVisible();

  // The input is one dumbbell; the total is shown under it.
  await expect(page.getByText(/Target .* · weight per hand/)).toBeVisible();
  const weight = page.getByLabel("Weight per hand (kg)", { exact: true });
  await weight.fill("12.5");
  await expect(page.getByText("2 × 12.5 kg = 25 kg total")).toBeVisible();
  await page.getByLabel("Increase Weight per hand (kg)").click(); // default step 2.5 per dumbbell
  await expect(weight).toHaveValue("15");
  await expect(page.getByText("2 × 15 kg = 30 kg total")).toBeVisible();
  await weight.fill("12.5");
  await page.getByRole("button", { name: "Validate set" }).click();

  // Set 2 carries the per-hand value forward; going back to set 1 shows it per hand too.
  await expect(page.getByText("Exercise 1/1 · Set 2/2")).toBeVisible();
  await expect(weight).toHaveValue("12.5");
  await page.getByRole("button", { name: "Set 1 done" }).click();
  await expect(weight).toHaveValue("12.5");
  await page.getByRole("button", { name: "Set 2" }).click();
  await page.getByRole("button", { name: "Validate set" }).click();
  await page.getByRole("button", { name: "Close recap" }).click({ position: { x: 5, y: 5 } });
  await page.getByRole("button", { name: "Finish session" }).click();

  // History keeps the total.
  await expect(page.getByRole("heading", { name: `Session ${name}` })).toBeVisible();
  await expect(page.getByLabel("Curl haltères set 1 weight (kg)")).toHaveValue("25");
  await expect(page.getByLabel("Curl haltères set 2 weight (kg)")).toHaveValue("25");

  // Cleanup.
  await page.goto("/config");
  const created = page.locator("details.config-item", { hasText: `Session ${name}` }).first();
  await created.locator("summary", { hasText: `Session ${name}` }).click();
  await created.getByRole("button", { name: "Delete", exact: true }).last().click();
  await created.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText(`Session ${name}`)).toHaveCount(0);
});

test("delete a session: swipe an in-progress one in history, and a finished one from its page", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await login(page);
  const rows = page.locator("main li");

  async function startSessionA() {
    await page.goto("/");
    const start = page.getByRole("button", { name: "Start session A" });
    if (!(await start.isVisible())) await page.locator("summary", { has: page.getByRole("heading", { name: "A", exact: true }) }).click();
    await start.click();
    await expect(page.getByRole("timer", { name: "Warmup time" })).toBeVisible();
  }

  async function swipeFirstRow() {
    // Drag from the badge: a desktop mouse drag starting on the link would drag the link itself.
    const box = (await rows.first().locator(".badge").boundingBox())!;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x - 120, y, { steps: 10 });
    await page.mouse.up();
    await rows.first().getByRole("button", { name: "Delete session" }).click();
  }

  // In progress, from the list: Cancel keeps it, Confirm removes it.
  await startSessionA();
  await page.goto("/history");
  await expect(rows.first()).toContainText("In progress");
  const count = await rows.count();
  await swipeFirstRow();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(rows).toHaveCount(count);
  await swipeFirstRow();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(rows).toHaveCount(count - 1);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Resume session" })).toHaveCount(0);

  // Finished, from its page.
  await startSessionA();
  await page.getByRole("button", { name: "Start workout" }).click();
  await page.getByRole("button", { name: "Finish session" }).click();
  await expect(page.getByText(/Total /)).toBeVisible();
  const url = new URL(page.url()).pathname;
  // Finishing may open the weekly streak celebration on top of the page; reload without it.
  await page.goto(url);
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page).toHaveURL(/\/history$/);
  await expect(page.locator(`a[href="${url}"]`)).toHaveCount(0);
});
