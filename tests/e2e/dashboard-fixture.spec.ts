import { expect, test } from "@playwright/test";

test.describe("Dashboard fixture vault", () => {
  test("loads the fixture vault without touching the real vault", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("button", { name: "Choose" })).toBeVisible();
    await expect(page.getByLabel("File browser").getByText("Read-only")).toBeVisible();
    await expect(page.locator(".active-directory-path")).toContainText("test/fixtures/vault");
    await expect(page.getByText(/Loaded \d+ notes from local directory/)).toBeVisible();

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await expect(page.getByText("Dashboard Fixture")).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("created", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("dashboard", { exact: true })).toBeVisible();
  });

  test("browses nested Markdown files from the directory tree", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await expect(page.getByText("Dashboard Fixture")).toBeVisible();

    const areasToggle = notesTree.getByRole("button", { name: /Areas/ });
    if ((await areasToggle.getAttribute("aria-expanded")) !== "true") {
      await areasToggle.click();
    }
    await expect(notesTree.getByRole("button", { name: /Alpha\.md/ })).toBeVisible();
    await expect(notesTree.getByRole("button", { name: /beta\.md/ })).toBeVisible();

    const deepToggle = notesTree.getByRole("button", { name: /Deep/ });
    if ((await deepToggle.getAttribute("aria-expanded")) !== "true") {
      await deepToggle.click();
    }
    await notesTree.getByRole("button", { name: /Roadmap\.md/ }).click();

    await expect(page.getByText("Roadmap").first()).toBeVisible();
    await expect(page.getByText("This deeply nested fixture note")).toBeVisible();
    await expect(page.getByText("Areas/Deep/Roadmap.md")).toBeVisible();
  });

  test("opens and closes the directory chooser safely", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Choose" }).click();

    const dialog = page.getByRole("dialog", { name: "Choose Directory" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".directory-current code")).toContainText("test/fixtures/vault");
    await expect(dialog.getByText(/directories, .*Markdown files/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Use Directory" })).toBeEnabled();

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Choose" })).toBeFocused();
  });

  test("shows a raw and rendered editor mode toggle with raw source active by default", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();

    const modeToggle = page.getByRole("group", { name: "Editor view mode" });
    await expect(modeToggle.getByRole("button", { name: "Raw" })).toHaveAttribute("aria-pressed", "true");
    await expect(modeToggle.getByRole("button", { name: "Rendered" })).toHaveAttribute("aria-pressed", "false");
    await expect(page.getByLabel("Markdown editor")).toContainText("---");
    await expect(page.getByLabel("Markdown editor")).toContainText("[[Today]]");
  });

  test("renders the selected note as readable Markdown", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.getByRole("button", { name: "Rendered" }).click();

    const preview = page.getByLabel("Rendered Markdown");
    await expect(page.getByRole("button", { name: "Rendered" })).toHaveAttribute("aria-pressed", "true");
    await expect(preview.getByRole("heading", { name: "Dashboard Fixture" })).toBeVisible();
    await expect(preview.locator("input[type='checkbox']")).toHaveCount(2);
    await expect(preview).toContainText("[[Today]]");
    await expect(preview).not.toContainText("created: 2026-06-11");
  });
});
