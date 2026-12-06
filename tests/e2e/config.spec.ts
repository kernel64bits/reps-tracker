import { expect, test } from "@playwright/test";
import { login, password } from "./helpers";

test("config: create a session, add and edit an exercise, reorder, delete; fits 375px", async ({ page }) => {
  test.skip(!password, "E2E_PASSWORD is required");
  await login(page);
  await page.goto("/config");

  const name = `T${Date.now() % 100000}`;
  await page.getByLabel("Name").last().fill(name);
  await page.getByRole("button", { name: "Create session" }).click();
  const session = page.locator("details.config-item", { hasText: `Session ${name}` }).first();
  await expect(session).toHaveAttribute("open", "");

  const add = async (title: string) => {
    await session.getByLabel(`New exercise in session ${name}`).fill(title);
    await session.getByRole("button", { name: "Add", exact: true }).click();
  };
  await add("Curl");
  const curl = session.locator(".config-sublist details", { hasText: "Curl" });
  await expect(curl).toHaveAttribute("open", ""); // a new exercise opens for editing
  await curl.getByLabel("Recommended max reps").fill("15");
  await curl.getByLabel("Sets in this session").fill("4");
  await curl.getByRole("button", { name: "Save" }).click();
  await expect(curl).toContainText("4 × 8-15 reps");

  await add("Pompes");
  await session.getByRole("button", { name: "Move Pompes up" }).click();
  await expect(session.locator("summary strong")).toHaveText([`Session ${name}`, "Pompes", "Curl"]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // Dragging an exercise box by its summary reorders it and the order survives a reload.
  await session.locator(".config-sublist summary", { hasText: "Pompes" }).click(); // collapse it so both boxes are on screen
  await expect(session.locator(".config-sublist details[open]", { hasText: "Pompes" })).toHaveCount(0); // wait for the close animation to end
  await session.locator(".config-sublist summary", { hasText: "Pompes" }).scrollIntoViewIfNeeded();
  const box = async (title: string) => (await session.locator(".config-sublist summary", { hasText: title }).boundingBox())!;
  const [from, to] = [await box("Pompes"), await box("Curl")];
  await page.mouse.move(from.x + 20, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 20, from.y + from.height / 2 + 20, { steps: 5 });
  await page.mouse.move(to.x + 20, to.y + to.height / 2 + 10, { steps: 10 });
  await page.mouse.up();
  await expect(session.locator("summary strong")).toHaveText([`Session ${name}`, "Curl", "Pompes"]);
  await page.reload();
  const reloaded = page.locator("details.config-item", { hasText: `Session ${name}` }).first();
  await expect(reloaded.locator("summary strong")).toHaveText([`Session ${name}`, "Curl", "Pompes"]);

  // Opening another exercise collapses the first.
  await session.locator(".config-sublist summary", { hasText: "Curl" }).click();
  await expect(session.locator(".config-sublist details[open]", { hasText: "Pompes" })).toHaveCount(0);

  await session.locator(".config-sublist summary", { hasText: "Pompes" }).click();
  const pompes = session.locator(".config-sublist details", { hasText: "Pompes" });
  await pompes.getByRole("button", { name: "Delete" }).click();
  await pompes.getByRole("button", { name: "Cancel" }).click(); // cancelling keeps it
  await expect(pompes).toHaveCount(1);
  await pompes.getByRole("button", { name: "Delete" }).click();
  await pompes.getByRole("button", { name: "Confirm delete" }).click();
  await expect(session.locator("summary strong")).toHaveText([`Session ${name}`, "Curl"]);

  await session.getByRole("button", { name: "Delete", exact: true }).last().click();
  await session.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByText(`Session ${name}`)).toHaveCount(0);
});
