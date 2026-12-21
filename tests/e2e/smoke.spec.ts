import { expect, test } from "@playwright/test";

test("landing page renders hero and navigation", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Reproduce bugs without the guesswork/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Get Started/i }).first()).toBeVisible();
});

test("setup and login pages are accessible", async ({ page }) => {
  await page.goto("/setup");
  await expect(page.getByRole("heading", { name: /First-Run Administrator Setup/i })).toBeVisible();
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: /Sign in to ReproBug/i })).toBeVisible();
});
