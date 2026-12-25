import { expect, test } from "@playwright/test";

test("a visitor signs up, holds a seat, pays, and cancels", async ({ page }) => {
  await page.goto("/");
  const events = page.locator('main a[href^="/events/"]');
  await expect(events.first().or(page.getByText("No events yet"))).toBeVisible();
  test.skip((await events.count()) === 0, "There are no events to book. Create one as an organizer first.");

  await page.getByRole("banner").getByRole("button", { name: "Sign up" }).click();
  const popup = page.getByRole("dialog");
  await popup.getByLabel("Email").fill(`e2e-${crypto.randomUUID()}@example.com`);
  await popup.getByLabel("Password").fill(crypto.randomUUID());
  await popup.getByRole("button", { name: "Sign up", exact: true }).click();
  await expect(popup).toBeHidden();

  await events.first().click();
  const seat = page.locator('button[aria-label^="Seat "]:enabled').first();
  const label = (await seat.getAttribute("aria-label"))!.split(",")[0];
  await seat.click();
  await page.getByRole("button", { name: "Hold 1 seat" }).click();

  await expect(page.getByRole("heading", { name: "Your seats are on hold" })).toBeVisible();
  await expect(page.getByText(label, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Pay / }).click();
  await expect(page.getByRole("heading", { name: "You're going!" })).toBeVisible();

  // Leaves the seat free again for the next run.
  await page.getByRole("button", { name: "Cancel this booking" }).click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByRole("heading", { name: "This booking is cancelled" })).toBeVisible();
});

test("a wrong password is explained in the popup", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Log in" }).click();
  const popup = page.getByRole("dialog");
  await popup.getByLabel("Email").fill("nobody@example.com");
  await popup.getByLabel("Password").fill("wrong-password");
  await popup.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(popup.getByRole("alert")).toHaveText("Invalid email or password");
});
