import { test, expect } from "./fixtures";

test("reproducible intentional demo failure", async ({ page }) => {
  test.skip(
    process.env.DEMO_FAILURE !== "1",
    "Set DEMO_FAILURE=1 to demonstrate the retained Playwright failure trace.",
  );

  await page.goto("/");

  await expect(
    page.getByRole("heading", {
      name: "This synthetic heading intentionally does not exist",
    }),
  ).toBeVisible();
});
