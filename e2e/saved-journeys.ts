import type { Page } from "@playwright/test";
import { test, expect, tabTo } from "./fixtures";

const favorite = (page: Page, id = 1) => page.getByRole("button", { name: new RegExp(`Favorite .*ID ${id}\\)`) });
const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });
const ahmed = (page: Page, list = "Favorites") =>
  region(page, list).getByRole("link", { name: "Ahmed Morgan (ID 1)" });

async function navigate(page: Page, name: string) {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
}

async function create(page: Page, name: string) {
  await page.getByRole("textbox", { name: "List name", exact: true }).fill(name);
  await page.getByRole("button", { name: "Create list" }).click();
}

async function saveAhmed(page: Page) {
  await page.goto("/users/1");
  await expect(page.getByRole("heading", { name: "Ahmed Morgan" })).toBeVisible();
  await favorite(page).click();
  await create(page, "Developers");
  await page.getByRole("checkbox", { name: "Developers" }).check();
}

test.describe("Saved Lists", () => {
  test.beforeEach(({ mock }) => mock.reset("ahmed"));

  test("AC1 AC9 keyboard favorite, profile and saved list stay in sync", async ({ page }) => {
    await page.goto("/users");
    const button = favorite(page);
    await expect(button).toBeEnabled();
    await tabTo(page, button);
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Space");
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /Show details for Ahmed/ }).click();
    await page.locator('[data-profile="1"]').click();
    await expect(page).toHaveURL(/users\/1$/);
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await navigate(page, "Saved Lists");
    await ahmed(page).click();
    await expect(page).toHaveURL(/users\/1$/);
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await navigate(page, "Users");
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await navigate(page, "Saved Lists");
    await expect(region(page, "Favorites")).toContainText("No members yet");
  });

  test("AC2 AC3 AC9 reload, rename, keyboard cancel and confirm", async ({ page }, info) => {
    await saveAhmed(page);
    await navigate(page, "Saved Lists");
    await expect(ahmed(page, "Developers")).toBeVisible();
    await page.reload();
    await expect(ahmed(page)).toBeVisible();
    const permanent = region(page, "Favorites");
    await expect(permanent.getByRole("button", { name: /Rename|Delete/ })).toHaveCount(0);
    await expect(ahmed(page, "Developers")).toBeVisible();
    await page.getByRole("button", { name: "Rename" }).click();
    await page.getByRole("textbox", { name: "New list name" }).fill("Engineers");
    await page.getByRole("button", { name: "Save name" }).click();
    const remove = region(page, "Engineers").getByRole("button", { name: "Delete", exact: true });
    await tabTo(page, remove);
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Delete Engineers?" });
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(remove).toBeFocused();
    await expect(ahmed(page, "Engineers")).toBeVisible();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    const confirm = dialog.getByRole("button", { name: "Confirm deletion" });
    await expect(confirm).toBeFocused();
    await expect(confirm).toHaveCSS("outline-style", "solid");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `coverage/trial-61/${info.project.name}-confirm.png` });
    await page.keyboard.press("Enter");
    await expect(region(page, "Engineers")).toHaveCount(0);
    await expect(ahmed(page)).toBeVisible();
  });

  test("AC4 independent custom memberships from directory details", async ({ page }) => {
    await saveAhmed(page);
    await navigate(page, "Users");
    await page.getByRole("button", { name: /Show details for Ahmed/ }).click();
    await expect(page.getByRole("checkbox", { name: "Developers" })).toBeChecked();
    await create(page, "Design");
    await page.getByRole("checkbox", { name: "Design" }).check();
    await favorite(page).click();
    await navigate(page, "Saved Lists");
    await expect(region(page, "Favorites")).toContainText("No members yet");
    await expect(ahmed(page, "Developers")).toBeVisible();
    await expect(ahmed(page, "Design")).toBeVisible();
    await region(page, "Developers").getByRole("button", { name: "Delete" }).click();
    await page.getByRole("button", { name: "Confirm deletion" }).click();
    await expect(region(page, "Developers")).toHaveCount(0);
    await expect(ahmed(page, "Design")).toBeVisible();
  });

  test("AC5 validate both create and rename", async ({ page }) => {
    await page.goto("/saved");
    await create(page, "Developers");
    await create(page, "Team");
    for (const name of ["   ", " developers ", "FAVORITES "]) {
      await create(page, name);
      await expect(page.getByRole("alert").filter({ hasText: /list name/ })).toBeVisible();
    }
    await page.getByRole("textbox", { name: "List name", exact: true }).clear();
    const team = region(page, "Team");
    await team.getByRole("button", { name: "Rename" }).click();
    for (const name of ["   ", " DEVELOPERS ", " favorites "]) {
      await team.getByRole("textbox").fill(name);
      await team.getByRole("button", { name: "Save name" }).click();
      await expect(team.getByRole("alert")).toBeVisible();
    }
    await expect(page.getByRole("region")).toHaveCount(3);
  });

  test("AC6 filters and paging preserve visibility, full omission allows removal", async ({ page, mock }) => {
    await saveAhmed(page);
    await navigate(page, "Users");
    await page.getByRole("searchbox").fill("Taylor");
    await expect(favorite(page)).toHaveCount(0);
    await navigate(page, "Saved Lists");
    await expect(ahmed(page)).toBeVisible();
    await navigate(page, "Users");
    await page.getByRole("searchbox").clear();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(favorite(page)).toHaveCount(0);
    await navigate(page, "Saved Lists");
    await expect(ahmed(page, "Developers")).toBeVisible();
    mock.reset("omit");
    await page.reload();
    await expect(page.getByText("Unavailable member (ID 1)")).toHaveCount(2);
    await region(page, "Favorites").getByRole("button", { name: /Remove/ }).click();
    await page.reload();
    await expect(region(page, "Favorites")).toContainText("No members yet");
    await expect(region(page, "Developers")).toContainText("Unavailable member (ID 1)");
  });

  test("AC7 HTTP 500 preserves both memberships through retry", async ({ page, mock }) => {
    await saveAhmed(page);
    mock.reset("http500");
    await page.goto("/saved");
    await expect(page.getByText(/Could not load the directory/)).toBeVisible();
    await expect(page.getByText(/Unavailable member/)).toHaveCount(0);
    await expect(page.getByText("User ID 1", { exact: true })).toHaveCount(2);
    mock.reset("ahmed");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(ahmed(page)).toBeVisible();
    await expect(ahmed(page, "Developers")).toBeVisible();
  });

  for (const mode of ["blocked", "quota"]) {
    test(`AC8 ${mode} storage preserves edits during navigation`, async ({ page }) => {
      await page.goto("/saved");
      await create(page, "Existing");
      await expect(region(page, "Existing")).toBeVisible();
      await page.addInitScript(mode => {
        if (mode === "blocked") {
          Object.defineProperty(window, "localStorage", {
            get() { throw new DOMException("Blocked", "SecurityError"); },
          });
        } else {
          Storage.prototype.setItem = () => { throw new DOMException("Full", "QuotaExceededError"); };
        }
      }, mode);
      await page.goto("/users");
      await favorite(page).click();
      const warning = page.getByText(/changes may be lost on reload/);
      await expect(warning).toContainText(mode === "blocked" ? "Cannot read" : "Cannot save");
      await page.getByRole("button", { name: /Show details for Ahmed/ }).click();
      await page.locator('[data-profile="1"]').click();
      await expect(page).toHaveURL(/users\/1$/);
      await expect(favorite(page)).toHaveAttribute("aria-pressed", "true");
      if (mode === "quota") await expect(page.getByRole("checkbox", { name: "Existing" })).toBeVisible();
      await create(page, "Temporary");
      await page.getByRole("checkbox", { name: "Temporary" }).check();
      await navigate(page, "Saved Lists");
      await expect(warning).toBeVisible();
      await expect(ahmed(page)).toBeVisible();
      await expect(ahmed(page, "Temporary")).toBeVisible();
      await region(page, "Favorites").getByRole("button", { name: /Remove/ }).click();
      await navigate(page, "Users");
      await expect(favorite(page)).toHaveAttribute("aria-pressed", "false");
      await page.getByRole("button", { name: /Show details for Ahmed/ }).click();
      await expect(page.getByRole("checkbox", { name: "Temporary" })).toBeChecked();
    });
  }

  test("AC10 same names retain distinct IDs", async ({ page }) => {
    await page.goto("/users/201");
    await favorite(page, 201).click();
    await page.goto("/users/202");
    await expect(favorite(page, 202)).toHaveAttribute("aria-pressed", "false");
    await favorite(page, 202).click();
    await navigate(page, "Saved Lists");
    const favorites = region(page, "Favorites");
    await expect(favorites.getByRole("link", { name: /Alex Morgan/ })).toHaveCount(2);
    await favorites.getByRole("button", { name: /Remove ID 201/ }).click();
    await expect(favorites.getByRole("link")).toHaveAttribute("href", "/users/202");
  });
});
