import { expect, test } from "@playwright/test";

test("sample timetable to a working dashboard", async ({ page }) => {
  await page.goto("/start");
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole("link", { name: "Create account" }).first().click();
  await expect(page).toHaveURL(/\/register/);
  const unique = `e2e.${Date.now()}@example.edu`;
  await page.getByLabel("Full name").fill("E2E Student");
  await page.getByLabel("Email address").fill(unique);
  await page.getByLabel("Password", { exact: true }).fill("Password123!");
  await page.getByLabel("Confirm password").fill("Password123!");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/start/);
  await page.getByRole("button", { name: /sample timetable/i }).click();
  await expect(page).toHaveURL(/review/);
  await page.getByRole("radio", { name: "BSc Computer Science", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/modules/);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/time/);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page).toHaveURL(/generating/);
  await expect(page.getByRole("heading", { name: /planned schedule/i })).toBeVisible();
  await page.getByRole("button", { name: /open today/i }).click();
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/exam/i);

  // replan shows a diff and can be kept/applied
  await page.getByRole("button", { name: "Replan" }).click();
  await expect(page.getByRole("dialog", { name: /plan, updated/i })).toBeVisible();
  await page.getByRole("button", { name: "Keep old plan" }).click();

  // calendar and settings render
  await page.getByRole("link", { name: "Calendar" }).first().click();
  await expect(page.getByRole("heading", { name: "Calendar" })).toBeVisible();
  await page.getByRole("link", { name: /^Me$/ }).first().click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
});

test("landing and privacy pages render", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "Privacy" }).first().click();
  await expect(page.getByRole("heading", { name: "Privacy" })).toBeVisible();
});
