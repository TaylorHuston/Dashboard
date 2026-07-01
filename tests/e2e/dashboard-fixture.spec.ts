import { expect, test, type Page } from "@playwright/test";

async function replaceEditorSource(page: Page, content: string) {
  await page.locator(".cm-content").click();
  await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
  await page.keyboard.insertText(content);
}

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
    await expect(notesTree.getByRole("button", { name: /Roadmap\.md/ })).toHaveAttribute("aria-current", "true");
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
    await expect(page.getByLabel("Markdown editor")).toContainText("![[Example.png]]");
  });

  test("renders the selected note as readable Markdown", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.getByRole("button", { name: "Rendered" }).click();

    await expect(page.getByRole("button", { name: "Rendered" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-h1")).toContainText("Dashboard Fixture");
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-h1")).not.toContainText("#");
    await expect(page.locator(".markdown-editor-rendered .cm-task-checkbox")).toHaveCount(2);
    await expect(page.locator(".markdown-editor-rendered")).toContainText("[[Today]]");
    await expect(page.locator(".markdown-editor-rendered")).toContainText("![[Example.png]]");
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-frontmatter").filter({ hasText: "created" })).toContainText(
      "created: 2026-06-11",
    );
  });

  test("renders plain dash list items as bullets in rendered mode", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await replaceEditorSource(
      page,
      [
        "# Bullet Fixture",
        "",
        "- First plain bullet",
        "- Second plain bullet",
        "",
      ].join("\n"),
    );

    await page.getByRole("button", { name: "Rendered" }).click();

    await expect(page.locator(".markdown-editor-rendered .cm-rendered-bullet")).toHaveCount(2);
    await expect(page.locator(".markdown-editor-rendered")).toContainText("First plain bullet");
    await expect(page.locator(".markdown-editor-rendered")).toContainText("Second plain bullet");
    await expect(page.locator(".markdown-editor-rendered")).not.toContainText("- First plain bullet");

    await page.getByRole("button", { name: "Raw" }).click();
    await expect(page.getByLabel("Markdown editor")).toContainText("- First plain bullet");
    await expect(page.getByLabel("Markdown editor")).toContainText("- Second plain bullet");
  });

  test("renders unsaved raw draft changes without writing to disk", async ({ page }) => {
    let writeRequests = 0;
    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected write during mode switch" });
    });

    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Draft preview line");

    await page.getByRole("button", { name: "Rendered" }).click();
    await expect(page.locator(".markdown-editor-rendered")).toContainText("Draft preview line");
    await page.getByRole("button", { name: "Raw" }).click();
    await expect(page.getByLabel("Markdown editor")).toContainText("Draft preview line");
    expect(writeRequests).toBe(0);
  });

  test("raw edit and explicit save persists through the local API @write", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();

    const savedLine = `Saved from Playwright ${Date.now()}`;
    const savedSource = [
      "---",
      "created: 2026-06-11",
      "status: edited",
      "tags:",
      "  - dashboard",
      "  - dash-005",
      "---",
      "",
      "# Dashboard Fixture",
      "",
      savedLine,
      "",
      "- [ ] Verify exact task syntax.",
      "",
      "See also [[Today]].",
      "",
      "![[Example.png]]",
      "",
      "```dataview",
      "TABLE file.mtime AS Updated",
      'FROM "06 Projects"',
      "```",
      "",
    ].join("\n");
    await replaceEditorSource(page, savedSource);

    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save" })).toBeHidden();
    await expect(page.getByText(`Saved Dashboard.md`)).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("status", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("edited", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("dashboard, dash-005", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Rendered" }).click();
    await expect(page.locator(".markdown-editor-rendered")).toContainText(savedLine);
    await expect(page.locator(".markdown-editor-rendered")).toContainText("[[Today]]");
    await expect(page.locator(".markdown-editor-rendered")).toContainText("![[Example.png]]");
    await expect(page.locator(".markdown-editor-rendered")).toContainText("TABLE file.mtime AS Updated");
    await expect(page.locator(".markdown-editor-rendered .cm-task-checkbox")).toHaveCount(1);

    await page.reload();
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await expect(page.getByLabel("Markdown editor")).toContainText(savedLine);
    await expect(page.getByLabel("Markdown editor")).toContainText("- [ ] Verify exact task syntax.");
    await expect(page.getByLabel("Markdown editor")).toContainText("[[Today]]");
    await expect(page.getByLabel("Markdown editor")).toContainText("![[Example.png]]");
    await expect(page.getByLabel("Markdown editor")).toContainText("```dataview");
    await expect(page.getByLabel("Note YAML").getByText("edited", { exact: true })).toBeVisible();
  });

  test("blocks save in read-only mode without writing", async ({ page }) => {
    let writeRequests = 0;
    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected read-only write" });
    });

    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Read-only draft");

    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Read-only mode blocks saving.")).toBeVisible();
    await expect(page.getByLabel("Markdown editor")).toContainText("Read-only draft");
    expect(writeRequests).toBe(0);
  });

  test("keeps unsaved draft visible after save failure @write", async ({ page }) => {
    await page.route("**/api/notes/write", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        status: 500,
        body: JSON.stringify({ error: "Simulated save failure" }),
      });
    });

    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Failed save draft");

    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Simulated save failure")).toBeVisible();
    await expect(page.getByLabel("Markdown editor")).toContainText("Failed save draft");
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
  });

  test("protects unsaved edits when selecting another file", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const dashboardFile = notesTree.getByRole("button", { name: /Dashboard\.md/ });
    await dashboardFile.click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Selection guard draft");

    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    const dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(dialog).toBeHidden();
    await expect(dashboardFile).toHaveAttribute("aria-current", "true");
    await expect(page.getByLabel("Markdown editor")).toContainText("Selection guard draft");

    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    await page.getByRole("dialog", { name: "Unsaved Changes" }).getByRole("button", { name: "Discard Changes" }).click();
    await expect(notesTree.getByRole("button", { name: /Today\.md/ })).toHaveAttribute("aria-current", "true");
    await expect(page.getByLabel("Markdown editor")).not.toContainText("Selection guard draft");
  });

  test("protects unsaved edits when refreshing or changing directory", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Refresh guard draft");

    await page.getByRole("button", { name: "Refresh" }).click();
    let dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("refresh the file list");
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(page.getByLabel("Markdown editor")).toContainText("Refresh guard draft");

    await page.getByRole("button", { name: "Choose" }).click();
    await page.getByRole("dialog", { name: "Choose Directory" }).getByRole("button", { name: "Use Directory" }).click();
    dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("change the active directory");
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(page.getByLabel("Markdown editor")).toContainText("Refresh guard draft");
  });

  test("keeps mode switching keyboard accessible and selected note stable", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const dashboardFile = notesTree.getByRole("button", { name: /Dashboard\.md/ });
    await dashboardFile.click();

    const renderedButton = page.getByRole("button", { name: "Rendered" });
    await renderedButton.focus();
    await expect(renderedButton).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(renderedButton).toHaveAttribute("aria-pressed", "true");
    await expect(dashboardFile).toHaveAttribute("aria-current", "true");
    await expect(page.getByLabel("Note YAML").getByText("created", { exact: true })).toBeVisible();
  });

  test("keeps unsupported Obsidian syntax readable and raw mode available", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    await page.getByRole("button", { name: "Rendered" }).click();

    await expect(page.locator(".markdown-editor-rendered")).toContainText("TABLE file.mtime AS Updated");
    await page.getByRole("button", { name: "Raw" }).click();
    await expect(page.getByLabel("Markdown editor")).toContainText("```dataview");
  });

  test("edits rendered Markdown presentation while preserving raw source", async ({ page }) => {
    let writeRequests = 0;
    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected write during rendered edit" });
    });

    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.getByRole("button", { name: "Rendered" }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("## Rendered Heading");
    await page.keyboard.press("Enter");
    await page.keyboard.type("**bold text** and `code text`");
    await page.keyboard.press("Enter");
    await page.keyboard.type("- [ ] rendered task");

    await expect(page.locator(".markdown-editor-rendered .cm-rendered-h2")).toContainText(
      "Rendered Heading",
    );
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-h2")).not.toContainText("##");
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-strong")).toContainText("bold text");
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-strong")).not.toContainText("**");
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-strong")).toHaveCSS(
      "font-weight",
      "850",
    );
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-code")).toContainText("code text");
    await expect(page.locator(".markdown-editor-rendered .cm-rendered-code")).not.toContainText("`");
    await expect(page.locator(".markdown-editor-rendered .cm-task-checkbox")).toHaveCount(3);

    await page.getByRole("button", { name: "Raw" }).click();
    await expect(page.getByLabel("Markdown editor")).toContainText("## Rendered Heading");
    await expect(page.getByLabel("Markdown editor")).toContainText("**bold text** and `code text`");
    await expect(page.getByLabel("Markdown editor")).toContainText("- [ ] rendered task");
    expect(writeRequests).toBe(0);
  });

  test("shows empty states in both editor modes when no note is selected", async ({ page }) => {
    await page.route("**/api/notes", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: "[]",
      });
    });

    await page.goto("/");

    await expect(page.getByLabel("Raw Markdown")).toContainText("No note selected");
    await page.getByRole("button", { name: "Rendered" }).click();
    await expect(page.getByLabel("Rendered Markdown")).toContainText("No note selected");
  });
});
