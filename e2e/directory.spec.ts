import "./saved-journeys";
import { test, expect, tabTo } from "./fixtures";

test.describe("directory journeys", () => {
  test("sorts and pages with the keyboard", async ({ page }, testInfo) => {
    await page.goto("/users");
    const rows = page.locator("tbody th");
    await expect(rows).toHaveCount(10);
    const sort = testInfo.project.name === "desktop"
      ? page.locator("button[data-sort='name']")
      : page.getByRole("button", { name: /Ascending/ });
    await expect(sort).toBeVisible();
    await tabTo(page, sort);
    await page.keyboard.press("Enter");
    await expect(rows.first()).toHaveText("Taylor Sample");
    const first = await rows.allTextContents();
    await tabTo(page, page.getByRole("button", { name: "Next", exact: true }));
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/page=2/);
    await expect(rows).toHaveCount(10);
    await expect(rows).not.toHaveText(first);
    await expect(rows.first()).toHaveText("Alex Sample");
  });

  test.beforeEach(async ({ mock }) => {
    mock.reset("normal");
  });

  test("searches, sorts and paginates users", async ({ page }, testInfo) => {
    await page.goto("/users");

    await expect(page.getByRole("heading", { level: 1, name: "Users" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Showing 23 of 23 users" })).toBeVisible();

    const firstRow = page.locator("tbody th[scope='row']").first();
    const beforeSort = await firstRow.textContent();

    if (testInfo.project.name === "desktop") {
      const nameSort = page.locator("button[data-sort='name']");
      await expect(nameSort.locator('..')).toHaveAttribute("aria-sort", "ascending");
      await nameSort.click();
      await expect(nameSort.locator('..')).toHaveAttribute("aria-sort", "descending");
    } else {
      await expect(page.getByRole("button", { name: "Ascending", exact: false })).toBeVisible();
      await page.getByRole("button", { name: "Ascending", exact: false }).click();
    }

    await expect(firstRow).not.toHaveText(beforeSort!);
    const firstPage = await page.locator("tbody th").allTextContents();

    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    if (testInfo.project.name === "desktop") await expect(page.getByRole("button", { name: "Page 2", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.locator("tbody th")).not.toHaveText(firstPage);

    if (testInfo.project.name === "mobile") {
      await expect(page.getByText("Page 2 of 3", { exact: true })).toBeVisible();
    }

    const search = page.getByRole("searchbox", { name: "Search users" });
    await search.fill("synthetic-201@example.test");
    await expect(search).toHaveValue("synthetic-201@example.test");
    await expect(page.getByRole("heading", { level: 2, name: "Showing 1 of 23 users" })).toBeVisible();

    await page.getByRole("button", { name: /Show details/ }).click();
    await expect(page.locator('[data-profile="201"]')).toBeVisible();

    await search.fill("");
    await expect(page.getByRole("heading", { level: 2, name: "Showing 23 of 23 users" })).toBeVisible();

    const screenshot = await page.screenshot({ fullPage: true });
    await testInfo.attach("directory-desktop-or-mobile.png", {
      body: screenshot,
      contentType: "image/png",
    });
  });

  test("handles an empty directory", async ({ page, mock }) => {
    mock.reset("empty");

    await page.goto("/users");

    await expect(page.getByText("No users available yet", { exact: true })).toBeVisible();
  });

  test("recovers after an upstream HTTP failure", async ({ page, mock }) => {
    mock.reset("recovery");

    await page.goto("/users");
    await expect(page.getByText("Couldn't load users", { exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Showing 23 of 23 users" })).toBeVisible();
  });

  test("supports keyboard-only directory navigation", async ({ page }) => {
    await page.goto("/users");

    const search = page.getByRole("searchbox", { name: "Search users" });
    await tabTo(page, search);
    await page.keyboard.press("Control+A");
    await page.keyboard.type("Acme Alpha");
    await expect(search).toHaveValue("Acme Alpha");
    await expect(page.getByRole("heading", { level: 2, name: "Showing 1 of 23 users" })).toBeVisible();

    const showDetails = page.getByRole("button", { name: /Show details/ });
    await tabTo(page, showDetails);
    await page.keyboard.press("Enter");

    const profileLink = page.locator('[data-profile="201"]');
    await tabTo(page, profileLink);
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/\/users\/201$/);
    await expect(page.getByRole("heading", { level: 1, name: "Alex Morgan" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Acme Alpha", exact: true })).toBeVisible();
  });
});
