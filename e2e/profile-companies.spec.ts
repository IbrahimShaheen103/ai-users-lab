import { test, expect, tabTo } from "./fixtures";

test.describe("profile and company journeys", () => {
  test("navigates duplicate names to distinct profiles", async ({ page }) => {
    await page.goto("/users/201");

    await expect(page).toHaveURL(/\/users\/201$/);
    await expect(page.getByRole("heading", { level: 1, name: "Alex Morgan" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Acme Alpha", exact: true })).toBeVisible();

    await page.goto("/users/202");

    await expect(page).toHaveURL(/\/users\/202$/);
    await expect(page.getByRole("heading", { level: 1, name: "Alex Morgan" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Acme Beta", exact: true })).toBeVisible();
  });

  test("opens company journeys and employee profiles", async ({ page }) => {
    await page.goto("/companies");

    await expect(page.getByRole("heading", { level: 1, name: "Companies" })).toBeVisible();

    const companyLink = page.getByRole("link", { name: /Acme Alpha/i });
    await expect(companyLink).toBeVisible();
    const companyHref = await companyLink.getAttribute("href");
    expect(companyHref).not.toBeNull();
    await tabTo(page, companyLink);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(new RegExp(`${companyHref!.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Acme Alpha" })).toBeVisible();

    const employeeButton = page.getByRole("button", { name: /Alex Morgan/i });
    await tabTo(page, employeeButton);
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "Alex Morgan" })).toBeVisible();
    await expect(dialog.getByText("synthetic-201@example.test", { exact: true })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await expect(employeeButton).toBeFocused();
  });

  test("uses a data-profile link for profile navigation", async ({ page }) => {
    await page.goto("/users");
    await page.getByRole("searchbox").fill("Acme Beta");
    await page.getByRole("button", { name: /Show details/ }).click();
    const colleagueLink = page.locator('[data-profile="202"]');
    await expect(colleagueLink).toBeVisible();
    await colleagueLink.click();

    await expect(page).toHaveURL(/\/users\/202$/);
    await expect(page.getByRole("heading", { level: 1, name: "Alex Morgan" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Acme Beta", exact: true })).toBeVisible();
  });
});
