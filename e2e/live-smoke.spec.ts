import { test, expect } from "@playwright/test";

test("@live-smoke DummyJSON and production app remain reachable", async ({ page }) => {
  test.skip(process.env.LIVE_SMOKE !== "1", "Enable explicitly with LIVE_SMOKE=1");

  const response = await fetch(
    "https://dummyjson.com/users?limit=0&skip=0",
  );

  expect(response.ok).toBeTruthy();

  const body = await response.json() as {
    users: unknown[];
    total: number;
    skip: number;
    limit: number;
  };

  expect(Array.isArray(body.users)).toBeTruthy();
  expect(body.total).toBeGreaterThanOrEqual(0);
  expect(body.skip).toBe(0);

  await page.goto("/users");
  await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Showing \d+ of [1-9]\d* users/ })).toBeVisible();
});
