import { expect, test } from "@playwright/test";

test("login page is usable on desktop and mobile", async ({ page }) => {
  await page.goto("/accounts/login");
  await expect(page.getByRole("heading", { name: /shalter cloud/i })).toBeVisible();
  await expect(page.getByLabel(/phone number, username, or email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: /log in/i })).toBeVisible();
});
