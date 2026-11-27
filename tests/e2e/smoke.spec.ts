import { expect, test } from "@playwright/test";

test("login page is usable on desktop and mobile", async ({ page }) => {
  await page.goto("/accounts/login");
  await expect(page.getByRole("heading", { name: /shalter cloud/i })).toBeVisible();
  await expect(page.getByLabel(/phone number, username, or email/i)).toBeVisible();
  await expect(page.getByLabel(/password/i)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("button", { name: /log in/i })).toBeVisible();
});

test("a new account can register and reach the authenticated shell", async ({ page }) => {
  const suffix = `${Date.now()}${Math.floor(Math.random() * 1000)}`;
  await page.goto("/accounts/emailsignup");
  await page.getByLabel("Email").fill(`e2e-${suffix}@example.com`);
  await page.getByLabel("Password").fill("ShalterE2E!123");
  await page.getByLabel("Full Name").fill("Shalter E2E");
  await page.getByLabel("Username").fill(`e2e_${suffix}`.slice(0, 30));
  await page.getByRole("button", { name: /sign up/i }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("main")).toBeVisible();
});
