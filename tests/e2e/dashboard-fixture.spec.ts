import fs from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import {
  defaultFixtureVaultPath,
  fixtureAlternateVaultPath,
  fixtureVaultPath,
} from "../../playwright.paths.js";

const defaultSidebarLayout = {
  leftWidth: 320,
  rightWidth: 320,
  leftCollapsed: false,
  rightCollapsed: false,
};

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const channels = color.match(/\d+/g)?.slice(0, 3).map(Number) ?? [];
    const linear = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
  };
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function writeFixtureDashboardConfig({
  piChatEnabled = false,
  sidebarLayout = defaultSidebarLayout,
  vaultPath = fixtureVaultPath,
}: {
  piChatEnabled?: boolean;
  sidebarLayout?: typeof defaultSidebarLayout;
  vaultPath?: string;
} = {}) {
  const dashboardDirectory = path.join(vaultPath, ".dashboard");
  fs.mkdirSync(dashboardDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(dashboardDirectory, "config.json"),
    `${JSON.stringify(
      {
        version: 1,
        plugins: {
          "core.pi-chat": {
            enabled: piChatEnabled,
          },
        },
        layout: {
          sidebars: sidebarLayout,
        },
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
}

async function replaceEditorSource(page: Page, content: string) {
  await page.locator(".cm-content").click();
  await page.keyboard.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
  await page.keyboard.insertText(content);
}

async function exactSourceFromEditor(page: Page) {
  return page.locator(".cm-line").evaluateAll((lines) =>
    lines.map((line) => line.textContent ?? "").join("\n"),
  );
}

const tableFixtureSource = fs.readFileSync(
  path.join(defaultFixtureVaultPath, "Table-Fixtures.md"),
  "utf8",
);

async function openAreasNote(page: Page, fileName: string) {
  await expect(page.getByText(/Loaded \d+ notes from local directory/)).toBeVisible();

  const mobileDrawerTrigger = page.getByRole("button", { name: "Open supporting panels" });
  if (await mobileDrawerTrigger.isVisible()) {
    await mobileDrawerTrigger.click();
  }

  const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
  const areasToggle = notesTree.getByRole("button", { name: /Areas/ });
  const fileButton = notesTree.locator("#note-tree-Areas").getByRole("button", { name: new RegExp(fileName) });

  if (!(await fileButton.isVisible())) {
    await areasToggle.click();
    await expect(areasToggle).toHaveAttribute("aria-expanded", "true");
  }

  await expect(fileButton).toBeVisible();
  await fileButton.click();
}

test.describe("Dashboard fixture vault", () => {
  test.beforeEach(async ({ page }) => {
    writeFixtureDashboardConfig();
    await page.request.put("/api/vault/root", { data: { path: fixtureVaultPath } });
  });

  test("uses a disposable vault instead of the source fixture", () => {
    expect(path.resolve(fixtureVaultPath)).not.toBe(path.resolve(defaultFixtureVaultPath));
  });

  test("loads the fixture vault without touching the real vault", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("button", { name: "Open settings" })).toBeVisible();
    await expect(page.getByLabel("File browser").getByText("Read-only")).toBeHidden();
    await expect(page.getByText("Active Directory")).toBeHidden();
    await expect(page.getByText(/Loaded \d+ notes from local directory/)).toBeVisible();

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await expect(page.getByText("Dashboard Fixture")).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("created", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("dashboard", { exact: true })).toBeVisible();
  });

  test("ignores an older note read after a newer source is selected", async ({ page }) => {
    const dashboardResponse = await page.request.get("/api/notes/read?path=Dashboard.md");
    let markDashboardReadStarted!: () => void;
    const dashboardReadStarted = new Promise<void>((resolve) => {
      markDashboardReadStarted = resolve;
    });
    let releaseDashboardRead!: () => void;
    const dashboardReadGate = new Promise<void>((resolve) => {
      releaseDashboardRead = resolve;
    });

    await page.route("**/api/notes/read?path=Dashboard.md*", async (route) => {
      markDashboardReadStarted();
      await dashboardReadGate;
      await route.fulfill({ response: dashboardResponse }).catch(() => undefined);
    });

    await page.goto("/");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await dashboardReadStarted;
    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");

    await replaceEditorSource(page, "# Newer local source\n");
    releaseDashboardRead();

    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("Newer local source");
    await expect(notesTree.getByRole("button", { name: /Today\.md/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");
  });

  test("fails closed when a newly selected note cannot be read", async ({ page }) => {
    await page.goto("/");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Dashboard");

    let todayReadAttempts = 0;
    await page.route("**/api/notes/read?path=Today.md*", async (route) => {
      todayReadAttempts += 1;
      if (todayReadAttempts === 1) {
        await route.fulfill({
          contentType: "application/json",
          status: 500,
          body: JSON.stringify({ error: "Simulated source read failure" }),
        });
        return;
      }
      await route.continue();
    });
    await notesTree.getByRole("button", { name: /Today\.md/ }).click();

    await expect(page.getByText("500 Internal Server Error")).toBeVisible();
    await expect(page.getByRole("textbox", { name: /Markdown source/ })).toHaveCount(0);
    await expect(page.getByLabel("Markdown editor").getByText("No note selected")).toBeVisible();
    await expect(notesTree.getByRole("button", { name: /Today\.md/ })).not.toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(new URL(page.url()).searchParams.get("note")).toBeNull();

    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await expect(page.getByLabel("Rendered Markdown source")).toBeVisible();
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");
    expect(todayReadAttempts).toBe(2);
  });

  test("opens settings with local app state and closes back to the gear", async ({ page }) => {
    await page.goto("/");

    const settingsButton = page.getByRole("button", { name: "Open settings" });
    await settingsButton.click();

    const dialog = page.getByRole("dialog", { name: "Settings" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Active directory");
    await expect(dialog).toContainText(fixtureVaultPath);
    await expect(dialog).toContainText("Mode");
    await expect(dialog).toContainText("Read-only");
    await expect(dialog).toContainText("Notes");
    await expect(dialog).toContainText("Index database");
    await expect(dialog.locator(".settings-value").filter({ hasText: ".dashboard/index.sqlite" })).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Choose Directory" })).toBeVisible();
    await expect(dialog.locator(".settings-value").filter({ hasText: ".dashboard/index.sqlite" })).toHaveCount(1);
    await expect(dialog.getByRole("button", { name: "Disabled" })).toBeVisible();

    const closeButton = dialog.getByRole("button", { name: "Close settings" });
    await expect(closeButton.locator(".lucide-x")).toBeVisible();
    await expect(closeButton).toHaveText("");
    await closeButton.click();
    await expect(dialog).toBeHidden();
    await expect(settingsButton).toBeFocused();
  });

  test("shows enabled Pi chat and streams a fake response below properties", async ({ page }) => {
    writeFixtureDashboardConfig({ piChatEnabled: true });
    let promptPayload: {
      prompt?: string;
      selectedNotePath?: string | null;
      expectedVaultRoot?: string;
    } | null = null;
    await page.route("**/api/agent/prompt", async (route) => {
      promptPayload = route.request().postDataJSON() as typeof promptPayload;
      await route.continue();
    });
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();

    const rightbar = page.getByLabel("Note properties");
    await expect(rightbar.getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(rightbar.getByRole("heading", { name: "Pi Chat" })).toBeVisible();
    await expect(rightbar.getByText("Context: saved file Dashboard.md")).toBeVisible();
    await expect(rightbar.getByLabel("Pi chat prompt")).toHaveCSS("resize", "none");

    await rightbar.getByLabel("Pi chat prompt").fill("Summarize this note");
    const sendButton = rightbar.getByRole("button", { name: "Send" });
    await expect(sendButton.locator(".lucide-send-horizontal")).toBeVisible();
    await expect(sendButton).toHaveText("");
    await sendButton.click();

    await expect(rightbar.getByText("Pi test response about Dashboard: Summarize this note")).toBeVisible();
    await expect(rightbar.getByText("Response complete.")).toBeVisible();
    expect(promptPayload).toMatchObject({
      prompt: "Summarize this note",
      selectedNotePath: "Dashboard.md",
      expectedVaultRoot: fixtureVaultPath,
    });
  });

  test("shows Pi send and abort interaction states on desktop", async ({ page }) => {
    writeFixtureDashboardConfig({ piChatEnabled: true });
    await page.route("**/api/agent/prompt", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
      await route
        .fulfill({ contentType: "text/plain", body: "Delayed fixture response" })
        .catch(() => undefined);
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    const rightbar = page.getByLabel("Note properties");
    await rightbar.getByLabel("Pi chat prompt").fill("Inspect control states");

    const send = rightbar.getByRole("button", { name: "Send" });
    await send.hover();
    await expect
      .poll(() => send.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe("rgb(39, 39, 42)");
    const sendBox = await send.boundingBox();
    expect(sendBox).not.toBeNull();
    await page.mouse.move(sendBox!.x + sendBox!.width / 2, sendBox!.y + sendBox!.height / 2);
    await page.mouse.down();
    await expect
      .poll(() => send.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe("rgb(63, 63, 70)");
    await page.mouse.up();

    const abort = rightbar.getByRole("button", { name: "Abort" });
    await expect(abort).toBeVisible();
    await abort.hover();
    await expect
      .poll(() => abort.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe("rgb(39, 39, 42)");
    const abortBox = await abort.boundingBox();
    expect(abortBox).not.toBeNull();
    await page.mouse.move(abortBox!.x + abortBox!.width / 2, abortBox!.y + abortBox!.height / 2);
    await page.mouse.down();
    await expect
      .poll(() => abort.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe("rgb(63, 63, 70)");
    await page.mouse.up();
    await expect(page.getByText("Response aborted.")).toBeVisible();
  });

  test("sends Pi chat prompts with Enter and keeps Shift Enter for new lines", async ({ page }) => {
    writeFixtureDashboardConfig({ piChatEnabled: true });
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();

    const rightbar = page.getByLabel("Note properties");
    const prompt = rightbar.getByLabel("Pi chat prompt");
    await prompt.fill("Keyboard");
    await prompt.press("Shift+Enter");
    await expect(prompt).toHaveValue("Keyboard\n");
    await prompt.pressSequentially("send");
    await prompt.press("Enter");

    await expect(rightbar.getByText("Pi test response about Dashboard: Keyboard\nsend")).toBeVisible();
    await expect(rightbar.getByText("Response complete.")).toBeVisible();
  });

  test("keeps Pi chat scrolled to the latest message", async ({ page }) => {
    writeFixtureDashboardConfig({ piChatEnabled: true });
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();

    const rightbar = page.getByLabel("Note properties");
    const transcript = rightbar.locator(".pi-chat-transcript");
    await expect(transcript).toBeVisible();

    for (let index = 1; index <= 8; index += 1) {
      const prompt = `Scroll check ${index} ${"detail ".repeat(20)}`;
      await rightbar.getByLabel("Pi chat prompt").fill(prompt);
      await rightbar.getByRole("button", { name: "Send" }).click();
      await expect(rightbar.getByText(`Pi test response about Dashboard: ${prompt}`)).toBeVisible();
    }

    const scrollState = await transcript.evaluate((element) => ({
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      scrollTop: element.scrollTop,
    }));

    expect(scrollState.scrollHeight).toBeGreaterThan(scrollState.clientHeight);
    expect(scrollState.scrollTop + scrollState.clientHeight).toBeGreaterThanOrEqual(scrollState.scrollHeight - 2);
  });

  test("shows Pi chat no-selected state when there is no selected note", async ({ page }) => {
    await page.route("**/api/notes", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: "[]",
      });
    });
    await page.goto("/");

    writeFixtureDashboardConfig({ piChatEnabled: true });
    await page.reload();

    const rightbar = page.getByLabel("Note properties");
    await expect(rightbar.getByText("No selected note")).toBeVisible();
  });

  test("shows saved-file context for unsaved drafts in Pi chat", async ({ page }) => {
    writeFixtureDashboardConfig({ piChatEnabled: true });
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    const rightbar = page.getByLabel("Note properties");
    await replaceEditorSource(page, "# Unsaved Dashboard Draft\n");
    await expect(rightbar.getByText("Context: saved file Dashboard.md; unsaved edits are not sent")).toBeVisible();
  });

  test("does not overflow the editor when Pi chat is enabled on narrow viewports", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 720 });
    writeFixtureDashboardConfig({ piChatEnabled: true });
    await page.goto("/");

    await expect(page.getByRole("dialog", { name: "Context" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Open Context" })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  });

  test("preserves desktop panes while intermediate and mobile use responsive overlays", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const fileBrowser = page.getByRole("complementary", { name: "File browser" });
    const editor = page.getByRole("region", { name: "Markdown editor" });
    const properties = page.getByRole("complementary", { name: "Note properties" });

    await expect(fileBrowser).toBeVisible();
    await expect(editor).toBeVisible();
    await expect(properties).toBeVisible();

    await page.setViewportSize({ width: 900, height: 720 });
    await expect(editor).toBeVisible();
    await expect(properties).toBeHidden();
    await expect(page.getByRole("button", { name: "Open Files" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open Context" })).toBeVisible();
    await expect(page.getByRole("dialog", { name: "Files" })).toBeHidden();
    await expect(page.getByRole("dialog", { name: "Context" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Close supporting panel" })).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(fileBrowser).toBeHidden();
    await expect(properties).toBeHidden();
    await expect(editor).toBeVisible();

    const drawerTrigger = page.getByRole("button", { name: "Open supporting panels" });
    await expect(drawerTrigger).toBeVisible();
    await expect(page.getByRole("button", { name: "Close supporting panels" })).toHaveCount(0);
    await drawerTrigger.click();
    const drawer = page.getByRole("dialog", { name: "Supporting panels" });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("tab", { name: "Files" })).toHaveAttribute("aria-selected", "true");
    await expect(drawer.getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
    await expect(drawer.getByRole("button", { name: "Collapse file browser" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Close supporting panels" })).toHaveCount(2);

    await drawer.getByRole("button", { name: "Close supporting panels" }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: "Close supporting panels" })).toHaveCount(0);
    await drawerTrigger.click();
    await page.locator(".mobile-drawer-scrim").click({ position: { x: 380, y: 400 } });
    await expect(drawer).toBeHidden();
    await expect(drawerTrigger).toBeFocused();

    await page.emulateMedia({ reducedMotion: "reduce" });
    await drawerTrigger.click();
    await expect(drawer).toHaveCSS("transition-duration", "1e-05s");
    await expect(page.locator(".mobile-drawer-scrim")).toHaveCSS("transition-duration", "1e-05s");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  });

  test("keeps intermediate Files and Context reachable as opposite-edge overlays", async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 720 });
    const layoutWrites: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "PUT" && request.url().includes("/api/layout/sidebars")) {
        layoutWrites.push(request.url());
      }
    });
    await page.goto("/");

    const editor = page.getByRole("region", { name: "Markdown editor" });
    const filesTrigger = page.getByRole("button", { name: "Open Files" });
    const contextTrigger = page.getByRole("button", { name: "Open Context" });
    await expect(editor).toBeVisible();
    await expect(filesTrigger).toBeVisible();
    await expect(contextTrigger).toBeVisible();
    await expect(page.getByRole("button", { name: "Close supporting panel" })).toHaveCount(0);

    await filesTrigger.click();
    const filesOverlay = page.getByRole("dialog", { name: "Files" });
    const contextOverlay = page.getByRole("dialog", { name: "Context" });
    await expect(filesOverlay).toBeVisible();
    await expect(contextOverlay).toBeHidden();
    await expect(page.getByRole("button", { name: "Close supporting panel" })).toHaveCount(1);
    const closeFiles = page.getByRole("button", { name: "Close Files" });
    await expect(closeFiles).toBeFocused();
    await expect(closeFiles).toHaveClass(/intermediate-overlay-trigger/);
    await expect(closeFiles.locator(".lucide-panel-left-close")).toHaveCount(1);
    await expect(closeFiles.locator(".lucide-x")).toHaveCount(0);
    const persistentSidebarToggles = page.locator(".sidebar-toggle-persistent");
    await expect(persistentSidebarToggles).toHaveCount(2);
    await expect(persistentSidebarToggles.nth(0)).toBeHidden();
    await expect(persistentSidebarToggles.nth(1)).toBeHidden();
    await expect(page.locator("main")).toHaveAttribute("inert", "");
    await expect.poll(async () => Math.round((await filesOverlay.boundingBox())?.x ?? -1)).toBe(0);
    await expect(filesOverlay.getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
    await closeFiles.click();
    await expect(filesOverlay).toBeHidden();
    await expect(page.getByRole("button", { name: "Close supporting panel" })).toHaveCount(0);
    await expect(page.locator("main")).not.toHaveAttribute("inert", "");
    await expect(filesTrigger).toBeFocused();

    await contextTrigger.click();
    await expect(contextOverlay).toBeVisible();
    await expect(filesOverlay).toBeHidden();
    const closeContext = page.getByRole("button", { name: "Close Context" });
    await expect(closeContext).toBeFocused();
    await expect(closeContext).toHaveClass(/intermediate-overlay-trigger/);
    await expect(closeContext.locator(".lucide-panel-right-close")).toHaveCount(1);
    await expect(closeContext.locator(".lucide-x")).toHaveCount(0);
    await expect(persistentSidebarToggles.nth(0)).toBeHidden();
    await expect(persistentSidebarToggles.nth(1)).toBeHidden();
    await expect(page.locator("main")).toHaveAttribute("inert", "");
    await expect.poll(async () => {
      const contextBox = await contextOverlay.boundingBox();
      return Math.round((contextBox?.x ?? 0) + (contextBox?.width ?? 0));
    }).toBe(900);
    await expect(contextOverlay.getByRole("heading", { name: "Properties" })).toBeVisible();
    await closeContext.click();
    await expect(contextOverlay).toBeHidden();
    await expect(contextTrigger).toBeFocused();

    await contextTrigger.click();
    await expect(contextOverlay).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(contextOverlay).toBeHidden();
    await expect(contextTrigger).toBeFocused();

    await filesTrigger.click();
    await page.locator(".intermediate-overlay-scrim").click({ position: { x: 850, y: 360 } });
    await expect(filesOverlay).toBeHidden();
    await expect(filesTrigger).toBeFocused();

    await contextTrigger.click();
    await expect(contextOverlay).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(contextOverlay).toBeHidden();
    await expect(filesTrigger).toBeHidden();
    await expect(contextTrigger).toBeHidden();
    await expect(page.getByRole("button", { name: "Open supporting panels" })).toBeVisible();
    expect(layoutWrites).toHaveLength(0);
  });

  test("traps focus in the mobile drawer, supports keyboard tabs, and restores its session tab", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    writeFixtureDashboardConfig({ piChatEnabled: true });
    const layoutWrites: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "PUT" && request.url().includes("/api/layout/sidebars")) {
        layoutWrites.push(request.url());
      }
    });
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Open supporting panels" });
    await trigger.click();
    const drawer = page.getByRole("dialog", { name: "Supporting panels" });
    await expect(page.locator("main")).toHaveAttribute("inert", "");

    const filesTab = drawer.getByRole("tab", { name: "Files" });
    const lastFile = drawer
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button")
      .last();
    await lastFile.focus();
    await lastFile.press("Tab");
    await expect(filesTab).toBeFocused();
    await filesTab.press("Shift+Tab");
    await expect(lastFile).toBeFocused();

    await filesTab.focus();
    await filesTab.press("ArrowRight");
    const contextTab = drawer.getByRole("tab", { name: "Context" });
    await expect(contextTab).toBeFocused();
    await expect(contextTab).toHaveAttribute("aria-selected", "true");
    await expect(drawer.getByRole("heading", { name: "Properties" })).toBeVisible();

    const prompt = drawer.getByLabel("Pi chat prompt");
    await prompt.focus();
    await prompt.press("Tab");
    await expect(contextTab).toBeFocused();
    await contextTab.press("Shift+Tab");
    await expect(prompt).toBeFocused();

    await contextTab.focus();
    await contextTab.press("Home");
    await expect(filesTab).toBeFocused();
    await filesTab.press("End");
    await expect(contextTab).toBeFocused();
    await contextTab.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();
    await expect(page.locator("main")).not.toHaveAttribute("inert", "");

    await trigger.click();
    await expect(contextTab).toHaveAttribute("aria-selected", "true");
    await page.setViewportSize({ width: 900, height: 720 });
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("dialog", { name: "Files" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Open Files" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open Context" })).toBeVisible();
    expect(layoutWrites).toEqual([]);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.getByRole("button", { name: "Open supporting panels" }).click();
    await expect(page.getByRole("tab", { name: "Files" })).toHaveAttribute("aria-selected", "true");
  });

  test("keeps a Pi response running while the mobile drawer is closed", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    writeFixtureDashboardConfig({ piChatEnabled: true });
    await page.route("**/api/agent/prompt", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 800));
      await route.fulfill({ contentType: "text/plain", body: "Preserved mobile response" });
    });
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Open supporting panels" });
    await trigger.click();
    const drawer = page.getByRole("dialog", { name: "Supporting panels" });
    await drawer.getByRole("tab", { name: "Context" }).click();
    await drawer.getByLabel("Pi chat prompt").fill("Keep working");
    await drawer.getByRole("button", { name: "Send" }).click();
    await expect(drawer.getByRole("button", { name: "Abort" })).toBeVisible();
    await drawer.getByRole("button", { name: "Close supporting panels" }).click();
    await expect(drawer).toBeHidden();

    await trigger.click();
    await expect(drawer.getByText("Preserved mobile response")).toBeVisible();
    await expect(drawer.getByText("Response complete.")).toBeVisible();
  });

  test("closes the mobile drawer only after accepted note selection and before Settings", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    const trigger = page.getByRole("button", { name: "Open supporting panels" });
    await trigger.click();
    let drawer = page.getByRole("dialog", { name: "Supporting panels" });
    const tree = drawer.getByRole("navigation", { name: "Markdown notes" });
    await tree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByLabel("Note title")).toBeFocused();
    expect(new URL(page.url()).searchParams.get("note")).toBe("Dashboard.md");

    await replaceEditorSource(page, "# Mobile draft\n");
    await trigger.click();
    drawer = page.getByRole("dialog", { name: "Supporting panels" });
    const areas = drawer.getByRole("button", { name: /Areas/ });
    if ((await areas.getAttribute("aria-expanded")) !== "true") await areas.click();
    const areasAlpha = drawer.locator("#note-tree-Areas").getByRole("button", { name: /Alpha\.md/ });
    await areasAlpha.click();
    const discardDialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(discardDialog).toBeVisible();
    const keepEditing = discardDialog.getByRole("button", { name: "Keep Editing" });
    const discardChanges = discardDialog.getByRole("button", { name: "Discard Changes" });
    await expect(keepEditing).toBeFocused();
    await discardChanges.focus();
    await discardChanges.press("Tab");
    await expect(keepEditing).toBeFocused();
    await keepEditing.press("Shift+Tab");
    await expect(discardChanges).toBeFocused();
    await discardChanges.press("Escape");
    await expect(discardDialog).toBeHidden();
    await expect(drawer).toBeVisible();
    await expect(areasAlpha).toBeFocused();

    await areasAlpha.click();
    await discardDialog.getByRole("button", { name: "Discard Changes" }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByLabel("Note title")).toBeFocused();
    expect(new URL(page.url()).searchParams.get("note")).toBe("Areas/Alpha.md");

    await trigger.click();
    drawer = page.getByRole("dialog", { name: "Supporting panels" });
    await drawer.getByRole("button", { name: "Open settings" }).click();
    await expect(drawer).toBeHidden();
    const settings = page.getByRole("dialog", { name: "Settings" });
    await expect(settings).toBeVisible();
    await settings.getByRole("button", { name: "Close settings" }).click();
    await expect(trigger).toBeFocused();
  });

  test("applies the bundled visual foundation, keyboard focus, and reduced motion", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const externalFontRequests: string[] = [];
    page.on("request", (request) => {
      const hostname = new URL(request.url()).hostname;
      if (
        request.resourceType() === "font" &&
        hostname !== "127.0.0.1" &&
        hostname !== "localhost"
      ) {
        externalFontRequests.push(request.url());
      }
    });

    await page.goto("/");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to editor" });
    await expect(skipLink).toBeFocused();
    await skipLink.press("Enter");
    await expect(page.locator("main#dashboard-editor")).toBeFocused();
    await expect(page.getByRole("heading", { name: "Dashboard Markdown editor", level: 1 })).toBeAttached();
    await expect(page.locator(".status-row code")).toBeVisible();

    const foundation = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      const technicalValue = document.querySelector(".status-row code");
      return {
        canvas: body.backgroundColor,
        interfaceFont: body.fontFamily,
        technicalFont: technicalValue ? getComputedStyle(technicalValue).fontFamily : "",
      };
    });
    expect(foundation.canvas).toBe("rgb(9, 9, 11)");
    expect(foundation.interfaceFont).toContain("Geist Variable");
    expect(foundation.technicalFont).toContain("Geist Mono Variable");
    expect(externalFontRequests).toEqual([]);

    const boundaries = await page.evaluate(() => {
      const borderWidth = (selector: string, side: "left" | "right" | "bottom") => {
        const element = document.querySelector(selector);
        if (!element) return "missing";
        const style = getComputedStyle(element);
        return side === "left"
          ? style.borderLeftWidth
          : side === "right"
            ? style.borderRightWidth
            : style.borderBottomWidth;
      };

      return {
        fileBrowser: borderWidth(".file-browser", "right"),
        rightbar: borderWidth(".rightbar", "left"),
        metadata: borderWidth(".metadata-line", "bottom"),
        propertyPanel: borderWidth(".panel", "bottom"),
        searchControl: borderWidth(".search", "bottom"),
      };
    });
    expect(boundaries).toEqual({
      fileBrowser: "0px",
      rightbar: "0px",
      metadata: "0px",
      propertyPanel: "0px",
      searchControl: "1px",
    });

    const editorGeometry = await page.evaluate(() => {
      const editor = document.querySelector(".markdown-editor")?.getBoundingClientRect();
      const codeMirror = document.querySelector(".cm-editor")?.getBoundingClientRect();
      const gutter = document.querySelector(".cm-gutters")?.getBoundingClientRect();
      return {
        editor: editor?.width ?? 0,
        codeMirror: codeMirror?.width ?? 0,
        gutter: gutter?.width ?? 0,
      };
    });
    expect(editorGeometry.editor).toBe(800);
    expect(editorGeometry.codeMirror).toBe(800);
    expect(editorGeometry.gutter).toBeGreaterThan(0);

    const headerAlignment = await page.evaluate(() => {
      const title = document.querySelector<HTMLElement>(".title-input")!;
      const metadata = document.querySelector<HTMLElement>(".metadata-line > span")!;
      const modeToggle = document.querySelector<HTMLElement>(".editor-mode-toggle")!;
      const line = document.querySelector<HTMLElement>(".cm-line")!;
      const textLeft = line.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(line).paddingLeft);
      return {
        textLeft,
        titleLeft: title.getBoundingClientRect().left,
        metadataLeft: metadata.getBoundingClientRect().left,
        modeToggleLeft: modeToggle.getBoundingClientRect().left,
      };
    });
    expect(headerAlignment.titleLeft).toBeCloseTo(headerAlignment.textLeft, 0);
    expect(headerAlignment.metadataLeft).toBeCloseTo(headerAlignment.textLeft, 0);
    expect(headerAlignment.modeToggleLeft).toBeCloseTo(headerAlignment.textLeft, 0);

    const renderedMetrics = await page.evaluate(() => {
      const editor = document.querySelector(".cm-editor");
      const scroller = document.querySelector(".cm-scroller");
      const content = document.querySelector(".cm-content");
      const line = document.querySelector(".cm-line");
      const gutters = document.querySelector(".cm-gutters");
      const gutterCell = document.querySelector(".cm-gutterElement");
      const modeButton = document.querySelector(".editor-mode-toggle button");
      if (!editor || !scroller || !content || !line || !gutters || !gutterCell || !modeButton) {
        throw new Error("Editor metrics unavailable");
      }
      const editorStyle = getComputedStyle(editor);
      const scrollerStyle = getComputedStyle(scroller);
      const contentStyle = getComputedStyle(content);
      const lineStyle = getComputedStyle(line);
      const gutterStyle = getComputedStyle(gutters);
      const gutterCellStyle = getComputedStyle(gutterCell);
      return {
        fontSize: Number.parseFloat(editorStyle.fontSize),
        lineHeightRatio:
          Number.parseFloat(contentStyle.lineHeight) / Number.parseFloat(editorStyle.fontSize),
        family: scrollerStyle.fontFamily,
        contentPadding: `${contentStyle.paddingTop} ${contentStyle.paddingRight}`,
        linePadding: `${lineStyle.paddingTop} ${lineStyle.paddingRight} ${lineStyle.paddingBottom} ${lineStyle.paddingLeft}`,
        gutterBorder: gutterStyle.borderRightWidth,
        gutterCellMinWidth: gutterCellStyle.minWidth,
        gutterCellPadding: `${gutterCellStyle.paddingTop} ${gutterCellStyle.paddingRight} ${gutterCellStyle.paddingBottom} ${gutterCellStyle.paddingLeft}`,
        modeHeight: modeButton.getBoundingClientRect().height,
      };
    });
    expect(renderedMetrics.fontSize).toBeCloseTo(15.36, 2);
    expect(renderedMetrics.lineHeightRatio).toBeCloseTo(1.68, 2);
    expect(renderedMetrics.family).toContain("Geist Variable");
    expect(renderedMetrics.contentPadding).toBe("14px 4px");
    expect(renderedMetrics.linePadding).toBe("0px 2px 0px 6px");
    expect(renderedMetrics.gutterBorder).toBe("0px");
    expect(renderedMetrics.gutterCellMinWidth).toBe("20px");
    expect(renderedMetrics.gutterCellPadding).toBe("0px 3px 0px 5px");
    expect(renderedMetrics.modeHeight).toBeGreaterThanOrEqual(32);

    await page.getByRole("button", { name: "Source" }).click();
    const sourceMetrics = await page.evaluate(() => {
      const editorStyle = getComputedStyle(document.querySelector(".cm-editor")!);
      const scrollerStyle = getComputedStyle(document.querySelector(".cm-scroller")!);
      const contentStyle = getComputedStyle(document.querySelector(".cm-content")!);
      return {
        fontSize: Number.parseFloat(editorStyle.fontSize),
        lineHeightRatio:
          Number.parseFloat(contentStyle.lineHeight) / Number.parseFloat(editorStyle.fontSize),
        family: scrollerStyle.fontFamily,
        tabSize: scrollerStyle.tabSize,
      };
    });
    expect(sourceMetrics.fontSize).toBeCloseTo(12.48, 2);
    expect(sourceMetrics.lineHeightRatio).toBeCloseTo(1.4, 2);
    expect(sourceMetrics.family).toContain("Geist Mono Variable");
    expect(sourceMetrics.tabSize).toBe("4");

    await page.getByLabel("Note title").fill("Project Atlas Renamed");
    await page.keyboard.press("Tab");
    const renameAction = page.getByRole("button", { name: "Rename", exact: true });
    await expect(renameAction).toBeFocused();
    const actionStyles = await page.evaluate(() => {
      const luminance = (color: string) => {
        const channels = color.match(/\d+/g)?.slice(0, 3).map(Number) ?? [];
        const linear = channels.map((channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
      };
      const read = (label: string) => {
        const element = Array.from(document.querySelectorAll("button")).find(
          (button) => button.textContent?.trim() === label,
        );
        if (!element) throw new Error(`${label} action unavailable`);
        const style = getComputedStyle(element);
        return {
          background: style.backgroundColor,
          foreground: style.color,
          border: style.borderTopWidth,
          outlineColor: style.outlineColor,
          outlineWidth: style.outlineWidth,
          height: element.getBoundingClientRect().height,
        };
      };
      const rename = read("Rename");
      const lighter = Math.max(luminance(rename.foreground), luminance(rename.background));
      const darker = Math.min(luminance(rename.foreground), luminance(rename.background));
      return {
        rename,
        cancel: read("Cancel"),
        renameContrast: (lighter + 0.05) / (darker + 0.05),
      };
    });
    expect(actionStyles.rename).toMatchObject({
      background: "rgb(63, 111, 153)",
      foreground: "rgb(255, 255, 255)",
      border: "0px",
      outlineColor: "rgb(63, 111, 153)",
      outlineWidth: "2px",
    });
    expect(actionStyles.cancel).toMatchObject({
      background: "rgb(24, 24, 27)",
      foreground: "rgb(244, 244, 245)",
      border: "0px",
    });
    expect(actionStyles.renameContrast).toBeGreaterThanOrEqual(4.5);
    expect(actionStyles.rename.height).toBeGreaterThanOrEqual(32);
    expect(actionStyles.cancel.height).toBeGreaterThanOrEqual(32);
    await renameAction.hover();
    await expect(renameAction).toHaveCSS("background-color", "rgb(54, 95, 131)");
    const renameHoverStyle = await renameAction.evaluate((element) => {
      const style = getComputedStyle(element);
      return { background: style.backgroundColor, foreground: style.color };
    });
    expect(contrastRatio(renameHoverStyle.foreground, renameHoverStyle.background)).toBeGreaterThanOrEqual(4.5);
    await page.mouse.move(0, 0);
    await page.keyboard.press("Tab");
    const cancelAction = page.getByRole("button", { name: "Cancel", exact: true });
    await expect(cancelAction).toBeFocused();
    const cancelFocus = await cancelAction.evaluate((element) => {
      const style = getComputedStyle(element);
      const channels = (color: string) => color.match(/\d+/g)?.slice(0, 3).map(Number) ?? [];
      const luminance = (color: string) => {
        const linear = channels(color).map((channel) => {
          const value = channel / 255;
          return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
      };
      const foreground = luminance(style.color);
      const background = luminance(style.backgroundColor);
      return {
        contrast: (Math.max(foreground, background) + 0.05) /
          (Math.min(foreground, background) + 0.05),
        outlineColor: style.outlineColor,
        outlineOffset: style.outlineOffset,
        outlineWidth: style.outlineWidth,
      };
    });
    expect(cancelFocus).toMatchObject({
      outlineColor: "rgb(63, 111, 153)",
      outlineOffset: "2px",
      outlineWidth: "2px",
    });
    expect(cancelFocus.contrast).toBeGreaterThanOrEqual(4.5);

    for (const [width, expectedEditorWidth] of [
      [900, 800],
      [390, 354],
    ] as const) {
      await page.setViewportSize({ width, height: 844 });
      const responsiveGeometry = await page.evaluate(() => {
        const line = document.querySelector<HTMLElement>(".cm-line")!;
        const textLeft = line.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(line).paddingLeft);
        return {
          editorWidth: document.querySelector(".markdown-editor")?.getBoundingClientRect().width ?? 0,
          pageOverflows: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          textLeft,
          titleLeft: document.querySelector<HTMLElement>(".title-input")!.getBoundingClientRect().left,
          metadataLeft: document.querySelector<HTMLElement>(".metadata-line > span")!.getBoundingClientRect().left,
          modeToggleLeft: document.querySelector<HTMLElement>(".editor-mode-toggle")!.getBoundingClientRect().left,
        };
      });
      expect(Math.round(responsiveGeometry.editorWidth)).toBe(expectedEditorWidth);
      expect(responsiveGeometry.pageOverflows).toBe(false);
      expect(responsiveGeometry.titleLeft).toBeCloseTo(responsiveGeometry.textLeft, 0);
      expect(responsiveGeometry.metadataLeft).toBeCloseTo(responsiveGeometry.textLeft, 0);
      expect(responsiveGeometry.modeToggleLeft).toBeCloseTo(responsiveGeometry.textLeft, 0);
      if (width === 390) {
        for (const mode of ["Source", "Rendered", "Rename", "Cancel"]) {
          const box = await page.getByRole("button", { name: mode, exact: true }).boundingBox();
          expect(box).not.toBeNull();
          expect(box!.height).toBeGreaterThanOrEqual(44);
          expect(box!.width).toBeGreaterThanOrEqual(44);
        }
      }
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole("button", { name: "Cancel", exact: true }).click();

    const shellMotion = await page.locator(".app-shell").evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        duration: Number.parseFloat(style.transitionDuration),
        property: style.transitionProperty,
      };
    });
    expect(shellMotion.property).toContain("grid-template-columns");
    expect(shellMotion.duration).toBeGreaterThan(0);

    const sidebarToggleAppearance = await page
      .getByRole("button", { name: "Collapse file browser" })
      .evaluate((element) => {
        const style = getComputedStyle(element);
        const icon = element.querySelector<SVGElement>(".sidebar-toggle-icon[data-active='true']");
        return {
          background: style.backgroundColor,
          border: style.borderTopWidth,
          iconWidth: icon?.getBoundingClientRect().width ?? 0,
        };
      });
    expect(sidebarToggleAppearance).toEqual({
      background: "rgba(0, 0, 0, 0)",
      border: "0px",
      iconWidth: 20,
    });

    await expect(page.locator(".file-row").first().locator(".lucide-file-text")).toBeVisible();

    const settings = page.getByRole("button", { name: "Open settings" });
    await page.keyboard.press("Tab");
    await settings.focus();
    const focus = await settings.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        color: style.outlineColor,
        offset: style.outlineOffset,
        width: style.outlineWidth,
      };
    });
    expect(focus).toEqual({ color: "rgb(63, 111, 153)", offset: "2px", width: "2px" });

    await page.emulateMedia({ reducedMotion: "reduce" });
    const reducedTransition = await settings.evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).transitionDuration),
    );
    expect(reducedTransition).toBeLessThanOrEqual(0.00001);
    const reducedShellTransition = await page.locator(".app-shell").evaluate((element) =>
      Number.parseFloat(getComputedStyle(element).transitionDuration),
    );
    expect(reducedShellTransition).toBeLessThanOrEqual(0.00001);
  });

  test("resizes, collapses, expands, and reloads both workbench sidebars @write", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const fileBrowser = page.getByRole("complementary", { name: "File browser" });
    const rightbar = page.getByRole("complementary", { name: "Note properties" });
    const leftResize = page.getByRole("separator", { name: "Resize file browser" });
    const rightResize = page.getByRole("separator", { name: "Resize note properties" });

    await expect(leftResize).toHaveAttribute("aria-valuenow", "320");
    const leftBox = await leftResize.boundingBox();
    expect(leftBox).not.toBeNull();
    const leftStartX = leftBox!.x + leftBox!.width / 2;
    const leftStartY = leftBox!.y + leftBox!.height / 2;
    await leftResize.dispatchEvent("pointerdown", {
      bubbles: true,
      buttons: 1,
      clientX: leftStartX,
      clientY: leftStartY,
      isPrimary: true,
      pointerId: 1,
      pointerType: "mouse",
    });
    await leftResize.dispatchEvent("pointermove", {
      bubbles: true,
      buttons: 1,
      clientX: leftStartX + 48,
      clientY: leftStartY,
      isPrimary: true,
      pointerId: 1,
      pointerType: "mouse",
    });
    await leftResize.dispatchEvent("pointerup", {
      bubbles: true,
      buttons: 0,
      clientX: leftStartX + 48,
      clientY: leftStartY,
      isPrimary: true,
      pointerId: 1,
      pointerType: "mouse",
    });
    await expect(leftResize).toHaveAttribute("aria-valuenow", "368");
    await expect(fileBrowser).toHaveCSS("width", "368px");

    await leftResize.press("End");
    await expect(leftResize).toHaveAttribute("aria-valuenow", "480");
    await expect(fileBrowser).toHaveCSS("width", "480px");

    const rightBox = await rightResize.boundingBox();
    expect(rightBox).not.toBeNull();
    const rightStartX = rightBox!.x + rightBox!.width / 2;
    const rightStartY = rightBox!.y + rightBox!.height / 2;
    await rightResize.dispatchEvent("pointerdown", {
      bubbles: true,
      buttons: 1,
      clientX: rightStartX,
      clientY: rightStartY,
      isPrimary: true,
      pointerId: 2,
      pointerType: "mouse",
    });
    await rightResize.dispatchEvent("pointermove", {
      bubbles: true,
      buttons: 1,
      clientX: rightStartX - 52,
      clientY: rightStartY,
      isPrimary: true,
      pointerId: 2,
      pointerType: "mouse",
    });
    await rightResize.dispatchEvent("pointerup", {
      bubbles: true,
      buttons: 0,
      clientX: rightStartX - 52,
      clientY: rightStartY,
      isPrimary: true,
      pointerId: 2,
      pointerType: "mouse",
    });
    await expect(rightResize).toHaveAttribute("aria-valuenow", "372");
    await expect(rightbar).toHaveCSS("width", "372px");

    await rightResize.press("End");
    await expect(rightResize).toHaveAttribute("aria-valuenow", "480");
    await expect(rightbar).toHaveCSS("width", "480px");

    const leftToggleBeforeCollapse = await page
      .getByRole("button", { name: "Collapse file browser" })
      .boundingBox();
    expect(leftToggleBeforeCollapse).not.toBeNull();
    await expect(
      page
        .getByRole("button", { name: "Collapse file browser" })
        .locator(".lucide-panel-left-close"),
    ).toHaveCSS("opacity", "1");
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes("/api/layout/sidebars") &&
          response.request().method() === "PUT" &&
          response.request().postData()?.includes('"leftCollapsed":true') === true,
      ),
      page.getByRole("button", { name: "Collapse file browser" }).click(),
    ]);
    await expect(page.getByLabel("Search Files")).toBeHidden();
    await expect(page.getByRole("button", { name: "Open settings" })).toBeVisible();
    const leftExpand = page.getByRole("button", { name: "Expand file browser" });
    await expect(leftExpand).toBeVisible();
    const leftToggleAfterCollapse = await leftExpand.boundingBox();
    expect(leftToggleAfterCollapse).not.toBeNull();
    expect(leftToggleAfterCollapse!.x).toBeCloseTo(leftToggleBeforeCollapse!.x, 0);
    expect(leftToggleAfterCollapse!.y).toBeCloseTo(leftToggleBeforeCollapse!.y, 0);
    await expect(leftExpand.locator(".lucide-panel-left-open")).toHaveCSS("opacity", "1");

    const rightToggleBeforeCollapse = await page
      .getByRole("button", { name: "Collapse note properties" })
      .boundingBox();
    expect(rightToggleBeforeCollapse).not.toBeNull();
    await expect(
      page
        .getByRole("button", { name: "Collapse note properties" })
        .locator(".lucide-panel-right-close"),
    ).toHaveCSS("opacity", "1");
    await Promise.all([
      page.waitForResponse(
        (response) =>
          response.url().includes("/api/layout/sidebars") &&
          response.request().method() === "PUT" &&
          response.request().postData()?.includes('"rightCollapsed":true') === true,
      ),
      page.getByRole("button", { name: "Collapse note properties" }).click(),
    ]);
    await expect(rightbar.getByRole("heading", { name: "Properties" })).toBeHidden();
    const rightExpand = page.getByRole("button", { name: "Expand note properties" });
    await expect(rightExpand).toBeVisible();
    const rightToggleAfterCollapse = await rightExpand.boundingBox();
    expect(rightToggleAfterCollapse).not.toBeNull();
    expect(rightToggleAfterCollapse!.x).toBeCloseTo(rightToggleBeforeCollapse!.x, 0);
    expect(rightToggleAfterCollapse!.y).toBeCloseTo(rightToggleBeforeCollapse!.y, 0);
    await expect(rightExpand.locator(".lucide-panel-right-open")).toHaveCSS("opacity", "1");

    const overflowWhileCollapsed = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflowWhileCollapsed).toBe(false);

    await page.reload();
    await expect(page.getByRole("button", { name: "Expand file browser" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Expand note properties" })).toBeVisible();

    await page.getByRole("button", { name: "Expand file browser" }).click();
    await expect(fileBrowser).toHaveCSS("width", "480px");
    await expect(page.getByLabel("Search Files")).toBeVisible();

    await page.getByRole("button", { name: "Expand note properties" }).click();
    await expect(rightbar).toHaveCSS("width", "480px");
    await expect(rightbar.getByRole("heading", { name: "Properties" })).toBeVisible();
  });

  test("keeps sidebar controls and note title usable on narrow viewports", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await page.goto("/");

    const drawerTrigger = page.getByRole("button", { name: "Open supporting panels" });
    await drawerTrigger.click();
    let drawer = page.getByRole("dialog", { name: "Supporting panels" });
    let notesTree = drawer.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();

    const titleFontSize = await page.locator(".title-input").evaluate((element) =>
      Number.parseFloat(window.getComputedStyle(element).fontSize),
    );
    expect(titleFontSize).toBeLessThanOrEqual(28);

    const titleBox = await page.getByLabel("Note title").boundingBox();
    expect(titleBox).not.toBeNull();
    expect(titleBox!.height).toBeGreaterThanOrEqual(44);

    for (const mode of ["Source", "Rendered"]) {
      const modeBox = await page.getByRole("button", { name: mode, exact: true }).boundingBox();
      expect(modeBox).not.toBeNull();
      expect(modeBox!.height).toBeGreaterThanOrEqual(44);
    }

    await replaceEditorSource(page, "# Narrow viewport draft\n");
    await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);

    const triggerBox = await drawerTrigger.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(triggerBox!.width).toBeGreaterThanOrEqual(44);
    expect(triggerBox!.height).toBeGreaterThanOrEqual(44);

    await drawerTrigger.click();
    drawer = page.getByRole("dialog", { name: "Supporting panels" });
    notesTree = drawer.getByRole("navigation", { name: "Markdown notes" });
    const drawerBox = await drawer.boundingBox();
    expect(drawerBox).not.toBeNull();
    expect(Math.round(drawerBox!.width)).toBe(390);
    const firstTreeRowBox = await notesTree.getByRole("button", { name: /Dashboard\.md/ }).boundingBox();
    expect(firstTreeRowBox).not.toBeNull();
    expect(firstTreeRowBox!.height).toBeGreaterThanOrEqual(44);

    await drawer.getByRole("button", { name: "Open settings" }).click();
    const settingsDialog = page.getByRole("dialog", { name: "Settings" });
    await settingsDialog.getByRole("button", { name: "Choose Directory" }).click();
    const directoryDialog = page.getByRole("dialog", { name: "Choose Directory" });
    const directoryRowBox = await directoryDialog.locator(".directory-entry").first().boundingBox();
    expect(directoryRowBox).not.toBeNull();
    expect(directoryRowBox!.height).toBeGreaterThanOrEqual(44);

    for (const actionName of [
      "Close directory browser",
      "Parent Directory",
      "Cancel",
      "Use Directory",
    ]) {
      const actionBox = await directoryDialog.getByRole("button", { name: actionName }).boundingBox();
      expect(actionBox).not.toBeNull();
      expect(actionBox!.height).toBeGreaterThanOrEqual(44);
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  });

  test("browses nested Markdown files from the directory tree", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await expect(page.getByText("Dashboard Fixture")).toBeVisible();

    const areasToggle = notesTree.getByRole("button", { name: /Areas/ });
    if ((await areasToggle.getAttribute("aria-expanded")) === "true") {
      await areasToggle.click();
    }
    await expect(areasToggle.locator(".lucide-folder")).toBeVisible();
    await areasToggle.click();
    await expect(areasToggle.locator(".lucide-folder-open")).toBeVisible();
    await expect(notesTree.locator("#note-tree-Areas").getByRole("button", { name: /Alpha\.md/ })).toBeVisible();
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

  test("uses URL-backed browser history to revisit selected notes", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const dashboard = notesTree.getByRole("button", { name: /Dashboard\.md/ });
    const today = notesTree.getByRole("button", { name: /Today\.md/ });

    await dashboard.click();
    await expect(page.getByLabel("Note title")).toHaveValue("Dashboard");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Dashboard.md");
    const historyLengthAfterDashboard = await page.evaluate(() => history.length);
    await dashboard.click();
    expect(await page.evaluate(() => history.length)).toBe(historyLengthAfterDashboard);

    await today.click();
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");

    await page.goBack();
    await expect(page.getByLabel("Note title")).toHaveValue("Dashboard");
    await expect(dashboard).toHaveAttribute("aria-current", "true");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Dashboard.md");

    await page.goForward();
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await expect(today).toHaveAttribute("aria-current", "true");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");
  });

  test("restores a deep-linked note and canonicalizes unsafe URL input without reading it", async ({ page }) => {
    await page.goto("/?note=Areas%2FDeep%2FRoadmap.md");
    await expect(page.getByLabel("Note title")).toHaveValue("Roadmap");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Areas/Deep/Roadmap.md");

    await page.reload();
    await expect(page.getByLabel("Note title")).toHaveValue("Roadmap");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Areas/Deep/Roadmap.md");

    const readPaths: string[] = [];
    await page.route("**/api/notes/read**", async (route) => {
      readPaths.push(new URL(route.request().url()).searchParams.get("path") ?? "");
      await route.continue();
    });
    await page.goto("/?note=..%2FPrivate.md");
    await expect(page.getByLabel("Note title")).not.toHaveValue("");
    expect(new URL(page.url()).searchParams.get("note")).not.toBe("../Private.md");
    expect(readPaths).not.toContain("../Private.md");

    const historyState = await page.evaluate(() => history.state);
    expect(JSON.stringify(historyState)).not.toContain(fixtureVaultPath);
    expect(JSON.stringify(historyState)).not.toMatch(/content|version|file:\/\//i);
  });

  test("restores a blocked Back transition and replays it once after explicit discard", async ({ page }) => {
    await page.goto("/");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const dashboard = notesTree.getByRole("button", { name: /Dashboard\.md/ });
    const today = notesTree.getByRole("button", { name: /Today\.md/ });

    await dashboard.click();
    await today.click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("History guard draft");

    await page.goBack();
    const dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toContainText("open Dashboard.md");
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await expect(page.locator(".cm-content")).toContainText("History guard draft");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");

    await page.goBack();
    await expect(dialog).toContainText("open Dashboard.md");
    await dialog.getByRole("button", { name: "Discard Changes" }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Dashboard");
    await expect(dashboard).toHaveAttribute("aria-current", "true");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Dashboard.md");
  });

  test("protects a dirty draft before Browser Back leaves Dashboard", async ({ page }) => {
    await page.goto("data:text/html,<title>Outside Dashboard</title>");
    await page.goto("/?note=Today.md");
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await replaceEditorSource(page, "# Protected outer-history draft\n");

    let beforeUnloadPrompted = false;
    page.once("dialog", async (dialog) => {
      beforeUnloadPrompted = dialog.type() === "beforeunload";
      await dialog.dismiss();
    });
    const attemptedBack = page.goBack({ timeout: 2_000 }).catch(() => null);
    await expect.poll(() => beforeUnloadPrompted).toBe(true);
    await attemptedBack;
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await expect(page.locator(".cm-content")).toContainText("Protected outer-history draft");
  });

  test("waits for an in-flight autosave before replaying Browser Back @write", async ({ page }) => {
    const todayFile = path.join(fixtureVaultPath, "Today.md");
    const originalSource = fs.readFileSync(todayFile, "utf8");
    const savedDraft = `# History autosave ${Date.now()}\n`;
    let releaseWrite: (() => void) | undefined;
    let writeRequests = 0;

    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
      await new Promise<void>((resolve) => {
        releaseWrite = resolve;
      });
      await route.continue();
    });

    try {
      await page.goto("/");
      const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
      await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
      await notesTree.getByRole("button", { name: /Today\.md/ }).click();
      await replaceEditorSource(page, savedDraft);
      await expect.poll(() => writeRequests).toBe(1);

      void page.goBack();
      await expect(page.getByLabel("Note title")).toHaveValue("Today");
      await expect.poll(() => new URL(page.url()).searchParams.get("note")).toBe("Today.md");

      releaseWrite?.();
      await expect(page.getByLabel("Note title")).toHaveValue("Dashboard");
      expect(new URL(page.url()).searchParams.get("note")).toBe("Dashboard.md");
      expect(fs.readFileSync(todayFile, "utf8")).toBe(savedDraft);
    } finally {
      releaseWrite?.();
      fs.writeFileSync(todayFile, originalSource, "utf8");
    }
  });

  test("searches indexed note title, path, and body text then opens a result", async ({ page }) => {
    await page.goto("/");

    const searchInput = page.getByLabel("Search Files");
    await searchInput.fill("deeply nested fixture");

    const searchResults = page.getByRole("navigation", { name: "Search results" });
    const roadmapResult = searchResults.getByRole("button", { name: /Roadmap/ });
    await expect(roadmapResult).toBeVisible();
    await expect(roadmapResult).toContainText("Areas/Deep/Roadmap.md");
    await expect(roadmapResult).toContainText("deeply nested fixture note");

    await searchInput.fill("Areas/Deep");
    await expect(searchResults.getByRole("button", { name: /Roadmap/ })).toBeVisible();

    await searchInput.fill("Dashboard Fixture");
    const dashboardResult = searchResults.getByRole("button", { name: /^Dashboard Dashboard\.md/ });
    await expect(dashboardResult).toBeVisible();
    await dashboardResult.click();

    await expect(dashboardResult).toHaveAttribute("aria-current", "true");
    await expect(page.locator(".cm-content")).toContainText("Dashboard Fixture");
  });

  test("recovers from no search results and restores the file tree when cleared", async ({ page }) => {
    await page.goto("/");

    const searchInput = page.getByLabel("Search Files");
    await searchInput.fill("no indexed note should match this phrase");

    const searchResults = page.getByRole("navigation", { name: "Search results" });
    await expect(searchResults).toContainText("No matching notes.");
    await expect(page.getByRole("navigation", { name: "Markdown notes" })).toBeHidden();

    await searchInput.fill("");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await expect(notesTree).toBeVisible();
    await expect(notesTree.getByRole("button", { name: /Dashboard\.md/ })).toBeVisible();
  });

  test("opens and closes the directory chooser safely", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Choose Directory" }).click();

    const dialog = page.getByRole("dialog", { name: "Choose Directory" });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(".directory-current code")).toContainText(fixtureVaultPath);
    await expect(dialog.getByText(/directories, .*Markdown files/)).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Use Directory" })).toBeEnabled();
    await expect(dialog.locator(".directory-entry .lucide-folder").first()).toBeVisible();
    await expect(dialog.locator(".directory-entry-file .lucide-file-text").first()).toBeVisible();
    const closeButton = dialog.getByRole("button", { name: "Close directory browser" });
    await expect(closeButton.locator(".lucide-x")).toBeVisible();
    await expect(closeButton).toHaveText("");

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: "Open settings" })).toBeFocused();
  });

  test("changes active directory from settings and refreshes settings paths", async ({ page }) => {
    await page.goto("/");
    const originalTree = page.getByRole("navigation", { name: "Markdown notes" });
    await originalTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await originalTree.getByRole("button", { name: /Today\.md/ }).click();

    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Choose Directory" }).click();

    const chooser = page.getByRole("dialog", { name: "Choose Directory" });
    await chooser.getByRole("button", { name: "Parent Directory" }).click();
    await chooser.getByRole("button", { name: /alternate-vault/ }).click();
    await expect(chooser.locator(".directory-current code")).toContainText(fixtureAlternateVaultPath);
    await chooser.getByRole("button", { name: "Use Directory" }).click();

    await expect(chooser).toBeHidden();
    await expect(page.getByText(/Loaded 1 notes from (selected|local) directory/)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Other\.md/ })).toBeVisible();
    expect(new URL(page.url()).searchParams.get("note")).toBe("Other.md");

    const readsAfterSwitch: string[] = [];
    await page.route("**/api/notes/read**", async (route) => {
      readsAfterSwitch.push(new URL(route.request().url()).searchParams.get("path") ?? "");
      await route.continue();
    });
    await page.goBack();
    await expect(page.getByLabel("Note title")).toHaveCount(0);
    expect(new URL(page.url()).searchParams.get("note")).toBeNull();
    expect(readsAfterSwitch).not.toContain("Dashboard.md");

    await page.getByRole("button", { name: "Open settings" }).click();
    const settings = page.getByRole("dialog", { name: "Settings" });
    await expect(settings).toContainText(fixtureAlternateVaultPath);
    await expect(settings.locator(".settings-value").filter({ hasText: "alternate-vault/.dashboard/index.sqlite" })).toBeVisible();
  });

  test("aborts and clears old-root Pi output before adopting a new directory", async ({ page }) => {
    writeFixtureDashboardConfig({ piChatEnabled: true });
    writeFixtureDashboardConfig({ piChatEnabled: true, vaultPath: fixtureAlternateVaultPath });
    await page.route("**/api/agent/prompt", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_200));
      await route.fulfill({ contentType: "text/plain", body: "Old vault private response" }).catch(() => undefined);
    });
    await page.goto("/");

    const rightbar = page.getByLabel("Note properties");
    await rightbar.getByLabel("Pi chat prompt").fill("Keep old context running");
    await rightbar.getByRole("button", { name: "Send" }).click();
    await expect(rightbar.getByRole("button", { name: "Abort" })).toBeVisible();

    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Choose Directory" }).click();
    const chooser = page.getByRole("dialog", { name: "Choose Directory" });
    await chooser.getByRole("button", { name: "Parent Directory" }).click();
    await chooser.getByRole("button", { name: /alternate-vault/ }).click();
    await chooser.getByRole("button", { name: "Use Directory" }).click();

    await expect(page.getByText(/Loaded 1 notes from (selected|local) directory/)).toBeVisible();
    await expect(rightbar.getByText("Pi chat context cleared after changing directories.")).toBeVisible();
    await expect(rightbar.getByText("Old vault private response")).toHaveCount(0);
    await page.waitForTimeout(1_300);
    await expect(rightbar.getByText("Old vault private response")).toHaveCount(0);
  });

  test("does not rebind an old relative note path after an external root change", async ({ page }) => {
    const sharedPath = "Same.md";
    fs.writeFileSync(path.join(fixtureVaultPath, sharedPath), "# Original root\n", "utf8");
    fs.writeFileSync(path.join(fixtureAlternateVaultPath, sharedPath), "# Alternate root\n", "utf8");

    try {
      await page.goto("/");
      const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
      await notesTree.getByRole("button", { name: /Same\.md/ }).click();
      await expect(page.locator(".cm-content")).toContainText("Original root");

      await page.request.put("/api/vault/root", { data: { path: fixtureAlternateVaultPath } });
      const readsAfterRootChange: string[] = [];
      await page.route("**/api/notes/read**", async (route) => {
        readsAfterRootChange.push(new URL(route.request().url()).searchParams.get("path") ?? "");
        await route.continue();
      });
      await page.getByRole("button", { name: "Refresh" }).click();

      await expect(page.getByLabel("Note title")).toHaveValue("Other");
      expect(new URL(page.url()).searchParams.get("note")).toBe("Other.md");
      expect(readsAfterRootChange).not.toContain(sharedPath);
    } finally {
      fs.rmSync(path.join(fixtureVaultPath, sharedPath), { force: true });
      fs.rmSync(path.join(fixtureAlternateVaultPath, sharedPath), { force: true });
    }
  });

  test("clears an in-flight Pi response after an external root change is refreshed", async ({ page }) => {
    writeFixtureDashboardConfig({ piChatEnabled: true });
    writeFixtureDashboardConfig({ piChatEnabled: true, vaultPath: fixtureAlternateVaultPath });
    await page.route("**/api/agent/prompt", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_200));
      await route.fulfill({ contentType: "text/plain", body: "Old external-root response" })
        .catch(() => undefined);
    });
    await page.goto("/");

    const rightbar = page.getByLabel("Note properties");
    await rightbar.getByLabel("Pi chat prompt").fill("Keep external context running");
    await rightbar.getByRole("button", { name: "Send" }).click();
    await expect(rightbar.getByRole("button", { name: "Abort" })).toBeVisible();

    await page.request.put("/api/vault/root", { data: { path: fixtureAlternateVaultPath } });
    await page.getByRole("button", { name: "Refresh" }).click();

    await expect(page.getByText(/Loaded 1 notes from local directory/)).toBeVisible();
    await expect(rightbar.getByText("Pi chat context cleared after the active directory changed."))
      .toBeVisible();
    await page.waitForTimeout(1_300);
    await expect(rightbar.getByText("Old external-root response")).toHaveCount(0);
  });

  test("does not rebind an old relative note path after an external root change and reload", async ({ page }) => {
    const sharedPath = "Same.md";
    fs.writeFileSync(path.join(fixtureVaultPath, sharedPath), "# Original root\n", "utf8");
    fs.writeFileSync(path.join(fixtureAlternateVaultPath, sharedPath), "# Alternate root\n", "utf8");

    try {
      await page.goto("/");
      await page.getByRole("navigation", { name: "Markdown notes" })
        .getByRole("button", { name: /Same\.md/ }).click();
      await expect(page.locator(".cm-content")).toContainText("Original root");

      await page.request.put("/api/vault/root", { data: { path: fixtureAlternateVaultPath } });
      const readsAfterReload: string[] = [];
      await page.route("**/api/notes/read**", async (route) => {
        readsAfterReload.push(new URL(route.request().url()).searchParams.get("path") ?? "");
        await route.continue();
      });
      await page.reload();

      await expect(page.getByLabel("Note title")).toHaveValue("Other");
      expect(new URL(page.url()).searchParams.get("note")).toBe("Other.md");
      expect(readsAfterReload).not.toContain(sharedPath);
    } finally {
      fs.rmSync(path.join(fixtureVaultPath, sharedPath), { force: true });
      fs.rmSync(path.join(fixtureAlternateVaultPath, sharedPath), { force: true });
    }
  });

  test("guards a failed new-root draft before traversing into an older root epoch @write", async ({ page }) => {
    await page.goto("/");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await notesTree.getByRole("button", { name: /Today\.md/ }).click();

    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Choose Directory" }).click();
    const chooser = page.getByRole("dialog", { name: "Choose Directory" });
    await chooser.getByRole("button", { name: "Parent Directory" }).click();
    await chooser.getByRole("button", { name: /alternate-vault/ }).click();
    await chooser.getByRole("button", { name: "Use Directory" }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Other");

    await page.route("**/api/notes/write", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        status: 500,
        body: JSON.stringify({ error: "Simulated save failure" }),
      });
    });
    await replaceEditorSource(page, "# New-root guarded draft\n");
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();

    await page.goBack();
    let dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Other");
    await expect(page.locator(".cm-content")).toContainText("New-root guarded draft");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Other.md");

    await page.goBack();
    dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await dialog.getByRole("button", { name: "Discard Changes" }).click();
    await expect(page.getByLabel("Note title")).toHaveCount(0);
    expect(new URL(page.url()).searchParams.get("note")).toBeNull();
  });

  test("opens one source-preserving editor in Rendered mode by default", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();

    const modeToggle = page.getByRole("group", { name: "Markdown editing mode" });
    await expect(modeToggle.getByRole("button", { name: "Rendered" })).toHaveAttribute("aria-pressed", "true");
    await expect(modeToggle.getByRole("button", { name: "Source" })).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".cm-editor.cm-markdown-rendered")).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Open note Today" })).toBeVisible();
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("![[Example.png]]");
  });

  test("renders valid GFM tables without changing read-only source or issuing writes", async ({ page }) => {
    let writeRequests = 0;
    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected table presentation write" });
    });

    await page.goto("/?note=Table-Fixtures.md");
    await expect(page.getByLabel("Note title")).toHaveValue("Table-Fixtures");

    const validHeader = page.locator(".cm-readable-table-row").filter({ hasText: "Item" });
    const validBody = page.locator(".cm-readable-table-row").filter({ hasText: "Alpha" });
    await expect(validHeader).toBeVisible();
    await expect(validBody).toBeVisible();
    const headerCells = validHeader.locator(".cm-readable-table-cell");
    await expect(headerCells).toHaveCount(3);
    await expect(headerCells.nth(0)).toHaveClass(/is-left/);
    await expect(headerCells.nth(1)).toHaveClass(/is-center/);
    await expect(headerCells.nth(2)).toHaveClass(/is-right/);
    expect(await headerCells.nth(1).evaluate((cell) => getComputedStyle(cell).textAlign)).toBe("center");
    expect(await headerCells.nth(2).evaluate((cell) => getComputedStyle(cell).textAlign)).toBe("right");
    await expect(validBody.locator(".cm-readable-strong")).toHaveText("Alpha");
    await expect(validBody.getByRole("link", { name: "Open note Ready" })).toBeVisible();
    const trailingCell = validBody.locator(".cm-readable-table-cell").nth(2);
    await expect(trailingCell).toHaveText("42");
    await expect(trailingCell).toBeVisible();
    await expect(validHeader.locator(".cm-widgetBuffer")).toHaveCount(0);
    await expect(validBody.locator(".cm-widgetBuffer")).toHaveCount(0);
    await expect(validBody.locator(".cm-readable-table-source")).toHaveText(
      "| **Alpha** | [[Today|Ready]] | 42 |",
    );

    const tableGeometry = await page.evaluate(() => {
      const gutterRight = document.querySelector<HTMLElement>(".cm-gutters")!
        .getBoundingClientRect().right;
      const rows = Array.from(document.querySelectorAll<HTMLElement>(".cm-readable-table-row"))
        .filter((row) => /Item|Alpha/.test(row.textContent ?? ""));
      return rows.map((row) => {
        const rowBox = row.getBoundingClientRect();
        const lineBox = row.closest<HTMLElement>(".cm-line")!.getBoundingClientRect();
        const cells = Array.from(row.querySelectorAll<HTMLElement>(".cm-readable-table-cell"))
          .map((cell) => cell.getBoundingClientRect());
        return {
          rowHeight: rowBox.height,
          rowWidth: rowBox.width,
          lineHeight: lineBox.height,
          cellTops: cells.map((cell) => cell.top),
          cellLefts: cells.map((cell) => cell.left),
          cellRights: cells.map((cell) => cell.right),
          gutterRight,
        };
      });
    });
    expect(tableGeometry).toHaveLength(2);
    for (const row of tableGeometry) {
      expect(row.rowHeight).toBeLessThanOrEqual(48);
      expect(row.rowWidth).toBe(384);
      expect(Math.abs(row.lineHeight - row.rowHeight)).toBeLessThanOrEqual(1);
      expect(Math.max(...row.cellTops) - Math.min(...row.cellTops)).toBeLessThanOrEqual(1);
      expect(row.cellLefts).toHaveLength(3);
      expect(row.cellLefts[0]).toBeGreaterThanOrEqual(row.gutterRight - 1);
      expect(row.cellLefts.every((left, index) => index === 0 || left >= row.cellRights[index - 1] - 1))
        .toBe(true);
    }
    expect(tableGeometry[1].cellLefts.every((left, index) =>
      Math.abs(left - tableGeometry[0].cellLefts[index]) <= 1
    )).toBe(true);

    const visibleTableGutterGlyphs = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>(".cm-lineNumbers .cm-gutterElement"))
        .filter((element) => ["5", "6", "7", "8"].includes(element.textContent?.trim() ?? ""))
        .filter((element) => getComputedStyle(element).visibility !== "hidden")
        .map((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const bounds = range.getBoundingClientRect();
          return { line: element.textContent?.trim() ?? "", top: bounds.top, bottom: bounds.bottom };
        }),
    );
    expect(visibleTableGutterGlyphs.map(({ line }) => line)).toEqual(["5", "7", "8"]);
    expect(visibleTableGutterGlyphs.every((glyph, index) =>
      index === 0 || glyph.top >= visibleTableGutterGlyphs[index - 1]!.bottom - 1
    )).toBe(true);

    const tableAria = await page.getByLabel("Rendered Markdown source").ariaSnapshot();
    expect(tableAria).toContain('- group "| Item | State | Score |"');
    expect(tableAria).toContain('group "| :--- | :---: | ---: |"');
    expect(tableAria).toContain('- group "| **Alpha** | [[Today|Ready]] | 42 |"');

    await page.setViewportSize({ width: 390, height: 844 });
    const mobileGeometry = await validBody.evaluate((row) => {
      const cells = Array.from(row.querySelectorAll<HTMLElement>(".cm-readable-table-cell"))
        .map((cell) => cell.getBoundingClientRect());
      const gutterRight = document.querySelector<HTMLElement>(".cm-gutters")!
        .getBoundingClientRect().right;
      return {
        height: row.getBoundingClientRect().height,
        lineHeight: row.closest<HTMLElement>(".cm-line")!.getBoundingClientRect().height,
        width: row.getBoundingClientRect().width,
        tops: cells.map((cell) => cell.top),
        lefts: cells.map((cell) => cell.left),
        widths: cells.map((cell) => cell.width),
        gutterRight,
        pageOverflows: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      };
    });
    expect(mobileGeometry.height).toBeLessThanOrEqual(48);
    expect(mobileGeometry.width).toBe(384);
    expect(Math.abs(mobileGeometry.lineHeight - mobileGeometry.height)).toBeLessThanOrEqual(1);
    expect(Math.max(...mobileGeometry.tops) - Math.min(...mobileGeometry.tops)).toBeLessThanOrEqual(1);
    expect(mobileGeometry.lefts).toHaveLength(3);
    expect(mobileGeometry.widths.every((width) => width > 0)).toBe(true);
    expect(mobileGeometry.lefts[0]).toBeGreaterThanOrEqual(mobileGeometry.gutterRight - 1);
    expect(mobileGeometry.pageOverflows).toBe(false);
    const mobileScroller = page.locator(".cm-scroller");
    await mobileScroller.evaluate((scroller, trailingCellElement) => {
      const cell = trailingCellElement as HTMLElement;
      const overflow = cell.getBoundingClientRect().right - scroller.getBoundingClientRect().right;
      scroller.scrollLeft += Math.max(0, overflow + 1);
    }, await trailingCell.elementHandle());
    await expect.poll(async () => {
      const cellBox = await trailingCell.boundingBox();
      const scrollerBox = await mobileScroller.boundingBox();
      return Boolean(cellBox && scrollerBox && cellBox.x >= scrollerBox.x - 1
        && cellBox.x + cellBox.width <= scrollerBox.x + scrollerBox.width + 1);
    }).toBe(true);
    await page.setViewportSize({ width: 1440, height: 900 });

    const emptyBody = page.locator(".cm-readable-table-row").filter({ hasText: "one \\| two" });
    const emptyCells = emptyBody.locator(".cm-readable-table-cell");
    await expect(emptyCells).toHaveCount(3);
    await expect(emptyCells.nth(0)).toHaveText("one | two");
    await expect(emptyBody).toHaveAttribute("aria-label", "| one \\| two |  | 7 |");
    await expect(emptyCells.nth(1)).toHaveText("");
    expect((await emptyCells.nth(1).boundingBox())?.width).toBeGreaterThan(0);
    await emptyCells.nth(1).click();
    const literalEmptyBody = page.locator(".cm-line").filter({ hasText: "| one \\| two |  | 7 |" });
    await expect(literalEmptyBody).toBeVisible();
    await expect(literalEmptyBody).not.toHaveClass(/cm-readable-table-row/);
    await page.getByPlaceholder("Search notes").click();
    await expect(emptyBody).toBeVisible();

    const malformedHeader = page.locator(".cm-line").filter({ hasText: "| Broken | Row |" });
    await expect(malformedHeader).toBeVisible();
    await expect(malformedHeader).not.toHaveClass(/cm-readable-table-row/);

    await page.getByLabel("Rendered Markdown source").focus();
    await page.getByRole("button", { name: "Source" }).click();
    await expect(page.getByLabel("Source Markdown source")).toBeFocused();
    await expect(page.getByLabel("Source Markdown source")).toContainText(
      "| **Alpha** | [[Today|Ready]] | 42 |",
    );
    const canonicalResponse = await page.request.get(
      "/api/notes/read?path=Table-Fixtures.md",
    );
    expect(canonicalResponse.ok()).toBe(true);
    expect((await canonicalResponse.json()).content).toBe(tableFixtureSource);
    await page.getByRole("button", { name: "Rendered" }).click();

    await page.locator(".cm-readable-table-row").filter({ hasText: "Item" })
      .locator(".cm-readable-table-cell").first().click();
    const literalHeader = page.locator(".cm-line").filter({ hasText: "| Item | State | Score |" });
    await expect(literalHeader).toBeVisible();
    await expect(literalHeader).not.toHaveClass(/cm-readable-table-row/);

    await page.getByRole("button", { name: "Source" }).click();
    const literalDelimiter = page.locator(".cm-line").filter({ hasText: "| :--- | :---: | ---: |" });
    await literalDelimiter.click();
    await page.getByRole("button", { name: "Rendered" }).click();
    await expect(literalDelimiter).toBeVisible();
    await expect(literalDelimiter).not.toHaveClass(/cm-readable-table-delimiter/);
    await page.getByPlaceholder("Search notes").click();
    await expect(literalDelimiter).toHaveClass(/cm-readable-table-delimiter/);
    expect(await page.locator(".cm-lineNumbers .cm-gutterElement").evaluateAll((elements) =>
      elements
        .filter((element) => element.textContent?.trim() === "6")
        .filter((element) => getComputedStyle(element).visibility !== "hidden")
        .map((element) => element.textContent?.trim()),
    )).toEqual([]);

    await page.getByRole("button", { name: "Source" }).click();
    const literalBody = page.locator(".cm-line").filter({
      hasText: "| **Alpha** | [[Today|Ready]] | 42 |",
    });
    await literalBody.click();
    await page.getByRole("button", { name: "Rendered" }).click();
    await expect(literalBody).toBeVisible();
    await expect(literalBody).not.toHaveClass(/cm-readable-table-row/);
    await expect(page.locator(".cm-content")).toBeFocused();
    await expect(page.locator(".cm-cursor-primary")).toBeVisible();
    expect(writeRequests).toBe(0);
  });

  test("keeps late and pathological GFM table projection bounded", async ({ page }) => {
    await page.goto("/?note=Table-Fixtures.md");
    const rendered = page.getByLabel("Rendered Markdown source");
    await rendered.press(process.platform === "darwin" ? "Meta+End" : "Control+End");
    await expect(page.locator(".cm-readable-table-row").filter({ hasText: "row 039" })).toBeVisible();

    const columns = Array.from({ length: 65 }, (_, index) => `C${index + 1}`);
    const overBudgetSource = [
      `| ${columns.join(" | ")} |`,
      `| ${columns.map(() => "---").join(" | ")} |`,
      `| ${columns.map((_, index) => String(index + 1)).join(" | ")} |`,
    ].join("\n");
    await replaceEditorSource(page, overBudgetSource);

    await expect(page.locator(".cm-line").first()).toContainText("| C1 | C2 | C3 |");
    await expect(page.locator(".cm-readable-table-row")).toHaveCount(0);
    await expect(page.locator(".cm-readable-table-cell")).toHaveCount(0);
    expect(await exactSourceFromEditor(page)).toBe(overBudgetSource);
  });

  for (const viewport of [
    { name: "desktop", width: 1440, height: 900 },
    { name: "intermediate", width: 900, height: 900 },
    { name: "mobile", width: 390, height: 844 },
  ]) {
    test(`contains wide GFM table overflow inside the editor at ${viewport.name} width`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/?note=Table-Fixtures.md");
      const rendered = page.getByLabel("Rendered Markdown source");
      const longTableLabel = page.locator(".cm-line").filter({ hasText: "Long table:" });
      await longTableLabel.click();
      await expect(page.locator(".cm-readable-table-row").filter({ hasText: "C01" })).toBeVisible();
      const wideHeader = page.locator(
        '.cm-readable-table-row[data-source^="| C01 | C02 |"][data-source$="| C11 | C12 |"]',
      );
      const wideBody = page.locator(
        '.cm-readable-table-row[data-source^="| 01 | 02 |"][data-source$="| 11 | 12 |"]',
      );
      await expect(wideHeader.locator(".cm-readable-table-cell")).toHaveCount(12);
      await expect(wideBody.locator(".cm-readable-table-cell")).toHaveCount(12);

      const geometry = await page.evaluate(() => {
        const scroller = document.querySelector<HTMLElement>(".cm-scroller")!;
        const editorWrap = document.querySelector<HTMLElement>(".editor-wrap")!;
        const documentColumn = document.querySelector<HTMLElement>(".document")!;
        return {
          scrollerClientWidth: scroller.clientWidth,
          scrollerScrollWidth: scroller.scrollWidth,
          editorWrapClientWidth: editorWrap.clientWidth,
          editorWrapScrollWidth: editorWrap.scrollWidth,
          documentWidth: documentColumn.getBoundingClientRect().width,
          pageClientWidth: document.documentElement.clientWidth,
          pageScrollWidth: document.documentElement.scrollWidth,
          wideRows: Array.from(document.querySelectorAll<HTMLElement>(".cm-readable-table-row"))
            .filter((row) => /C01|V01/.test(row.textContent ?? ""))
            .map((row) => ({
              height: row.getBoundingClientRect().height,
              lineHeight: row.closest<HTMLElement>(".cm-line")!.getBoundingClientRect().height,
              topSpread: (() => {
                const tops = Array.from(row.querySelectorAll<HTMLElement>(".cm-readable-table-cell"))
                  .map((cell) => cell.getBoundingClientRect().top);
                return Math.max(...tops) - Math.min(...tops);
              })(),
            })),
        };
      });
      expect(geometry.scrollerScrollWidth).toBeGreaterThan(geometry.scrollerClientWidth);
      expect(geometry.editorWrapScrollWidth).toBeLessThanOrEqual(geometry.editorWrapClientWidth + 1);
      expect(geometry.pageScrollWidth).toBeLessThanOrEqual(geometry.pageClientWidth + 1);
      expect(geometry.documentWidth).toBeLessThanOrEqual(800);
      expect(geometry.wideRows.length).toBeGreaterThanOrEqual(1);
      expect(geometry.wideRows.every((row) =>
        row.height <= 48
        && Math.abs(row.lineHeight - row.height) <= 1
        && row.topSpread <= 1
      )).toBe(true);
      const beforePageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const scroller = page.locator(".cm-scroller");
      await scroller.evaluate((element) => {
        element.scrollLeft = element.scrollWidth;
      });
      await expect.poll(async () => {
        const lastHeader = await wideHeader.locator(".cm-readable-table-cell").nth(11).boundingBox();
        const lastBody = await wideBody.locator(".cm-readable-table-cell").nth(11).boundingBox();
        const scrollerBox = await scroller.boundingBox();
        return Boolean(lastHeader && lastBody && scrollerBox
          && lastHeader.x >= scrollerBox.x - 1
          && lastHeader.x + lastHeader.width <= scrollerBox.x + scrollerBox.width + 1
          && lastBody.x >= scrollerBox.x - 1
          && lastBody.x + lastBody.width <= scrollerBox.x + scrollerBox.width + 1);
      }).toBe(true);
      await expect(wideHeader.locator(".cm-readable-table-cell").nth(11)).toHaveText("C12");
      await expect(wideBody.locator(".cm-readable-table-cell").nth(11)).toHaveText("12");
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(beforePageWidth);
      if (viewport.width >= 900) expect(geometry.documentWidth).toBeGreaterThanOrEqual(790);
      await expect(page.locator(".cm-content")).toBeFocused();
      await expect(page.locator(".cm-cursor-primary")).toBeVisible();
    });
  }

  test("opens a resolved Rendered wikilink by pointer and keyboard without guessing", async ({ page }) => {
    await page.goto("/");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const dashboard = notesTree.getByRole("button", { name: /Dashboard\.md/ });
    await dashboard.click();

    const link = page.getByRole("link", { name: "Open note Today" });
    await expect(link).toHaveAttribute("href", "#");
    await link.click();
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");

    await dashboard.click();
    const keyboardLink = page.getByRole("link", { name: "Open note Today" });
    await keyboardLink.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(keyboardLink).toBeFocused();
    await expect(keyboardLink).toHaveCSS("outline-style", "solid");
    await keyboardLink.press("Enter");
    await expect(page.getByLabel("Note title")).toHaveValue("Today");

    await dashboard.click();
    await page.getByRole("link", { name: "Open note uppercase stem" }).click();
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("Uppercase Extension");

    await dashboard.click();
    await page.getByRole("link", { name: "Open note uppercase extension" }).click();
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("Uppercase Extension");

    await dashboard.click();
    for (const viewport of [
      { width: 900, height: 800 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await expect(page.getByRole("link", { name: "Open note Today" })).toBeVisible();
      expect((await page.locator(".document").boundingBox())?.width).toBeLessThanOrEqual(800);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    let unexpectedReadRequests = 0;
    await page.route("**/api/notes/read**", async (route) => {
      unexpectedReadRequests += 1;
      await route.continue();
    });
    await replaceEditorSource(page, "caret\n\n[[Missing target]] [[Alpha]] ![[Embed.png]] [[#Same note]]");
    await page.locator(".cm-line").first().click();
    await expect(page.getByLabel("Missing target, note not found")).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByLabel("Alpha, multiple matching notes")).toHaveAttribute("aria-disabled", "true");
    await expect(page.getByRole("link", { name: /Missing target/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Alpha/ })).toHaveCount(0);
    await page.getByLabel("Alpha, multiple matching notes").click();
    await expect(page.getByLabel("Note title")).toHaveValue("Dashboard");
    expect(unexpectedReadRequests).toBe(0);
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("![[Embed.png]] [[#Same note]]");
    await page.getByRole("button", { name: "Source" }).click();
    await expect(page.getByLabel("Source Markdown source")).toContainText("[[Missing target]]");
  });

  test("keeps the same focused editor, draft, selection, scroll, and undo history across modes", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    let writeRequests = 0;
    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected write during mode switch" });
    });

    const longDraft = `${Array.from({ length: 120 }, (_, index) => `## Line ${index + 1}`).join("\n")}\nPersistent draft`;
    await replaceEditorSource(page, longDraft);
    const editor = page.locator(".cm-editor");
    await editor.evaluate((element) => element.setAttribute("data-e2e-editor", "persistent"));
    const readableHeadings = page.locator(".cm-readable-heading");
    await expect(readableHeadings.first()).toBeVisible();
    expect(await readableHeadings.count()).toBeLessThan(120);
    expect((await page.locator(".document").boundingBox())?.width).toBeLessThanOrEqual(800);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
      ),
    ).toBe(true);
    await page.locator(".cm-content").click({ position: { x: 220, y: 300 } });
    await page.keyboard.type("VISIBLE-DRAFT");
    await page.keyboard.press("Shift+ArrowLeft");
    const scroller = page.locator(".cm-scroller");
    await scroller.evaluate((element) => {
      (element as HTMLElement).style.height = "300px";
      (element as HTMLElement).style.overflow = "auto";
      element.scrollTop = 600;
    });
    expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Source" }).click();
    await expect(page.locator('.cm-editor[data-e2e-editor="persistent"]')).toHaveCount(1);
    await expect(page.locator(".cm-content")).toBeFocused();
    await expect(page.getByLabel("Source Markdown source")).toContainText("VISIBLE-DRAFT");
    expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);

    const selectionText = await page.evaluate(() => window.getSelection()?.toString());
    expect(selectionText).toBe("T");
    await page.keyboard.press(process.platform === "darwin" ? "Meta+z" : "Control+z");
    await expect(page.getByLabel("Source Markdown source")).not.toContainText("VISIBLE-DRAFT");
    expect(writeRequests).toBe(0);
  });

  test("Rendered interprets supported Markdown away from the caret and reveals exact active-line source", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Dashboard\.md/ }).click();
    const source = [
      "# Heading",
      "",
      "Setext heading",
      "==============",
      "",
      "Paragraph with *emphasis*, **strong**, ***both***, `code`, and [link](https://example.com).",
      "",
      "> Quote",
      "",
      "- bullet",
      "1. ordered",
      "- [ ] task",
      "- [ ]",
      "1. [x]",
      "",
      "---",
      "",
      "```js",
      "const value = true;",
      "```",
      "",
      "[[Wiki]] ![[Embed.png]]",
      "Text <span>**literal inline HTML**</span> tail",
      "> [!NOTE] literal callout",
      "```dataview",
      "TABLE file.mtime",
      "```",
    ].join("\n");
    await replaceEditorSource(page, source);
    await page.locator(".cm-line").last().click();

    await expect(page.locator(".cm-readable-heading")).toHaveCount(2);
    await expect(page.locator(".cm-readable-strong", { hasText: "strong" })).toContainText("strong");
    await expect(page.locator(".cm-readable-emphasis", { hasText: "emphasis" })).toContainText("emphasis");
    await expect(page.locator(".cm-readable-code").first()).toContainText("code");
    await expect(page.locator(".cm-readable-link")).toContainText("link");
    await expect(page.locator(".cm-readable-quote")).toHaveCount(1);
    await expect(page.locator(".cm-readable-unordered-marker")).toHaveCount(1);
    await expect(page.locator(".cm-readable-ordered-marker")).toHaveCount(1);
    await expect(page.locator(".cm-readable-task-marker")).toHaveCount(3);
    await expect(page.locator(".cm-readable-rule-marker")).toHaveCount(1);
    await expect(page.locator(".cm-readable-wikilink.is-missing")).toContainText("Wiki");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("![[Embed.png]]");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("**literal inline HTML**");
    await expect(page.locator(".cm-readable-strong", { hasText: "literal inline HTML" })).toHaveCount(0);
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("> [!NOTE] literal callout");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("```dataview");
    const nestedStrong = page.locator(".cm-readable-strong", { hasText: "both" });
    await expect(nestedStrong).toHaveCSS("font-style", "italic");
    await expect(nestedStrong).toHaveCSS("font-weight", "850");

    const setextLine = page.locator(".cm-line", { hasText: "Setext heading" });
    await setextLine.click();
    await expect(setextLine).not.toHaveClass(/cm-readable-heading/);
    await expect(page.locator(".cm-line", { hasText: "==============" })).toBeVisible();

    const searchInput = page.getByPlaceholder("Search notes");
    await searchInput.click();
    await expect(searchInput).toBeFocused();
    await expect(setextLine).toHaveClass(/cm-readable-heading/);

    await page.getByRole("button", { name: "Source" }).click();
    expect(
      await page.getByLabel("Source Markdown source").evaluate((element) =>
        Array.from(element.querySelectorAll(".cm-line"), (line) => line.textContent ?? "").join("\n"),
      ),
    ).toBe(source);
    await page.getByRole("button", { name: "Rendered" }).click();
    const firstLine = page.locator(".cm-line").first();
    await firstLine.click();
    await expect(firstLine).toContainText("# Heading");
    await expect(firstLine).not.toHaveClass(/cm-readable-heading/);
  });

  test("autosaves an exact GFM table draft through the versioned source lifecycle @write", async ({ page }) => {
    const notePath = path.join(fixtureVaultPath, "Table-Fixtures.md");
    const originalSource = fs.readFileSync(notePath, "utf8");
    const exactTableDraft = [
      "# Persisted Table",
      "",
      "| Name | State | Score |",
      "| :--- | :---: | ---: |",
      "| one \\| two | **ready** | 42 |",
      "| short | row |",
      "",
      "No syntax normalization.",
      "",
    ].join("\n");
    const writes: Array<{
      path?: string;
      content?: string;
      expectedVersion?: string;
      expectedVaultRoot?: string;
    }> = [];
    await page.route("**/api/notes/write", async (route) => {
      writes.push(route.request().postDataJSON() as (typeof writes)[number]);
      await route.continue();
    });

    try {
      await page.goto("/?note=Table-Fixtures.md");
      await replaceEditorSource(page, exactTableDraft);
      await expect(page.getByText("Saved", { exact: true })).toBeVisible();
      await expect.poll(() => fs.readFileSync(notePath, "utf8")).toBe(exactTableDraft);
      expect(writes).toHaveLength(1);
      expect(writes[0]).toMatchObject({
        path: "Table-Fixtures.md",
        content: exactTableDraft,
        expectedVaultRoot: fixtureVaultPath,
      });
      expect(writes[0]?.expectedVersion).toMatch(/^[a-f0-9]{64}$/);

      await page.getByRole("button", { name: "Source" }).click();
      expect(await exactSourceFromEditor(page)).toBe(exactTableDraft);
      await page.getByRole("button", { name: "Rendered" }).click();
      await expect(page.locator(".cm-readable-table-row").filter({ hasText: "ready" })).toBeVisible();

      await page.getByRole("navigation", { name: "Markdown notes" })
        .getByRole("button", { name: /Today\.md/ }).click();
      await expect(page.getByLabel("Note title")).toHaveValue("Today");
      await page.goBack();
      await expect(page.getByLabel("Note title")).toHaveValue("Table-Fixtures");
      await page.reload();
      await expect(page.getByLabel("Note title")).toHaveValue("Table-Fixtures");
      await page.getByRole("button", { name: "Source" }).click();
      expect(await exactSourceFromEditor(page)).toBe(exactTableDraft);
      expect(fs.readFileSync(notePath, "utf8")).toBe(exactTableDraft);
      expect(writes).toHaveLength(1);
    } finally {
      fs.writeFileSync(notePath, originalSource, "utf8");
    }
  });

  test("autosave persists exact Markdown through the local API @write", async ({ page }) => {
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

    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
    await expect(page.getByText(`Saved Dashboard.md`)).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("status", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("edited", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Note YAML").getByText("dashboard, dash-005", { exact: true })).toBeVisible();

    await expect(page.getByLabel("Rendered Markdown source")).toContainText(savedLine);
    await expect(page.getByRole("link", { name: "Open note Today" })).toBeVisible();
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("![[Example.png]]");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("TABLE file.mtime AS Updated");

    await page.reload();
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.getByRole("button", { name: "Source" }).click();
    await expect(page.locator(".cm-content")).toContainText(savedLine);
    await expect(page.locator(".cm-content")).toContainText("- [ ] Verify exact task syntax.");
    await expect(page.locator(".cm-content")).toContainText("[[Today]]");
    await expect(page.locator(".cm-content")).toContainText("![[Example.png]]");
    await expect(page.locator(".cm-content")).toContainText("```dataview");
    await expect(page.getByLabel("Note YAML").getByText("edited", { exact: true })).toBeVisible();
  });

  test("a small autosaved edit preserves CRLF line endings @write", async ({ page }) => {
    const notePath = path.join(fixtureVaultPath, "Line Endings.md");
    const source = "# Line Endings\r\n\r\nFirst\r\nSecond\r\n";
    fs.writeFileSync(notePath, source, "utf8");

    try {
      await page.goto("/");
      const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
      await notesTree.getByRole("button", { name: /Line Endings\.md/ }).click();
      await page.getByRole("button", { name: "Source" }).click();
      await page.getByLabel("Source Markdown source").click();
      await page.keyboard.press(process.platform === "darwin" ? "Meta+Home" : "Control+Home");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("End");
      await page.keyboard.type(" edited");

      await expect(page.getByText("Saved", { exact: true })).toBeVisible();
      await expect.poll(() => fs.readFileSync(notePath, "utf8")).toBe(
        "# Line Endings\r\n\r\nFirst edited\r\nSecond\r\n",
      );
    } finally {
      fs.rmSync(notePath, { force: true });
    }
  });

  test("blocks autosave in read-only mode without writing", async ({ page }) => {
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

    await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
    await expect(page.getByText("Read-only mode: saving is unavailable.")).toBeVisible();
    await expect(page.locator(".cm-content")).toContainText("Read-only draft");
    await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
    expect(writeRequests).toBe(0);
  });

  test("keeps a failed autosave draft visible and exposes Retry without a loop @write", async ({ page }) => {
    let writeRequests = 0;
    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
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

    await expect(page.getByText("Simulated save failure")).toBeVisible();
    await expect(page.locator(".cm-content")).toContainText("Failed save draft");
    const retry = page.getByRole("button", { name: "Retry" });
    await expect(retry).toBeVisible();
    await page.setViewportSize({ width: 390, height: 844 });
    const retryBox = await retry.boundingBox();
    expect(retryBox).not.toBeNull();
    expect(retryBox!.height).toBeGreaterThanOrEqual(44);
    await page.waitForTimeout(1000);
    expect(writeRequests).toBe(1);
    await retry.click();
    await expect(page.getByText("Simulated save failure")).toBeVisible();
    expect(writeRequests).toBe(2);
    await page.waitForTimeout(1000);
    expect(writeRequests).toBe(2);
  });

  test("Cmd or Ctrl S flushes the same pending versioned autosave operation @write", async ({ page }) => {
    let writePayload:
      | {
          path?: string;
          content?: string;
          expectedVersion?: string;
          expectedVaultRoot?: string;
        }
      | undefined;
    let writeRequests = 0;
    let releaseWrite!: () => void;
    const writeGate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    let shouldDelayWrite = true;
    await page.route("**/api/notes/write", async (route) => {
      if (shouldDelayWrite) {
        shouldDelayWrite = false;
        await writeGate;
      }
      await route.continue();
    });
    page.on("request", (request) => {
      if (request.method() === "PUT" && request.url().includes("/api/notes/write")) {
        writeRequests += 1;
        writePayload = request.postDataJSON() as typeof writePayload;
      }
    });
    await page.goto("/");
    await page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Dashboard\.md/ }).click();
    await replaceEditorSource(page, "# Keyboard save\n\nExact source.\n");

    await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
    await expect(page.getByText("Saving…")).toBeVisible();
    await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
    expect(writeRequests).toBe(1);
    releaseWrite();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    expect(writePayload).toMatchObject({
      path: "Dashboard.md",
      content: "# Keyboard save\n\nExact source.\n",
    });
    expect(writePayload?.expectedVersion).toMatch(/^[a-f0-9]{64}$/);
    expect(writePayload?.expectedVaultRoot).toBe(fixtureVaultPath);
    await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
    await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
    expect(writeRequests).toBe(1);
  });

  test("queues edits made while an autosave request is in flight @write", async ({ page }) => {
    let releaseFirstWrite!: () => void;
    const firstWriteGate = new Promise<void>((resolve) => {
      releaseFirstWrite = resolve;
    });
    const payloads: Array<{ content: string; expectedVersion: string }> = [];
    await page.route("**/api/notes/write", async (route) => {
      payloads.push(route.request().postDataJSON() as (typeof payloads)[number]);
      if (payloads.length === 1) {
        await firstWriteGate;
      }
      await route.continue();
    });

    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: /Dashboard\.md/ })
      .click();
    await replaceEditorSource(page, "# First autosave generation\n");
    await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
    await expect(page.getByText("Saving…")).toBeVisible();

    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Newer queued generation");
    await page.waitForTimeout(900);
    expect(payloads).toHaveLength(1);

    releaseFirstWrite();
    await expect.poll(() => payloads.length).toBe(2);
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    expect(payloads[0]?.content).toBe("# First autosave generation\n");
    expect(payloads[1]?.content).toContain("Newer queued generation");
    expect(payloads[1]?.expectedVersion).not.toBe(payloads[0]?.expectedVersion);
  });

  test("rejects a stale-tab autosave after another tab switches the active vault root @write", async ({
    page,
    context,
  }) => {
    const sharedSource = "# Shared source\n";
    const primaryFile = path.join(fixtureVaultPath, "Same.md");
    const alternateFile = path.join(fixtureAlternateVaultPath, "Same.md");
    fs.writeFileSync(primaryFile, sharedSource, "utf8");
    fs.writeFileSync(alternateFile, sharedSource, "utf8");
    const secondPage = await context.newPage();

    try {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Markdown notes" })
        .getByRole("button", { name: /Same\.md/ })
        .click();
      await secondPage.goto("/");

      const switchStatus = await secondPage.evaluate(async (nextRoot) => {
        const response = await fetch("/api/vault/root", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ path: nextRoot }),
        });
        return response.status;
      }, fixtureAlternateVaultPath);
      expect(switchStatus).toBe(200);

      await replaceEditorSource(page, "# Stale tab draft\n");
      await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");

      await expect(page.getByRole("alert")).toContainText(
        "Active directory changed. Your draft is retained.",
      );
      await expect(page.getByLabel("Rendered Markdown source")).toContainText("Stale tab draft");
      expect(fs.readFileSync(primaryFile, "utf8")).toBe(sharedSource);
      expect(fs.readFileSync(alternateFile, "utf8")).toBe(sharedSource);
    } finally {
      await page.request.put("/api/vault/root", { data: { path: fixtureVaultPath } });
      await secondPage.close();
      fs.rmSync(primaryFile, { force: true });
      fs.rmSync(alternateFile, { force: true });
    }
  });

  test("waits for an in-flight autosave before wikilink navigation @write", async ({ page }) => {
    let releaseWrite!: () => void;
    const writeGate = new Promise<void>((resolve) => {
      releaseWrite = resolve;
    });
    await page.route("**/api/notes/write", async (route) => {
      await writeGate;
      await route.continue();
    });

    await page.goto("/");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await replaceEditorSource(page, "# Delayed save draft\n\n[[Today]]\n");
    await page.locator(".cm-content").press(process.platform === "darwin" ? "Meta+s" : "Control+s");
    await expect(page.getByText("Saving…")).toBeVisible();

    await page.locator(".cm-line").first().click();
    const guardedLink = page.getByRole("link", { name: "Open note Today" });
    await guardedLink.click();
    await expect(notesTree.getByRole("button", { name: /Dashboard\.md/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
    releaseWrite();
    await expect(notesTree.getByRole("button", { name: /Today\.md/ })).toHaveAttribute(
      "aria-current",
      "true",
    );

    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("Keep the real vault");
    await expect(page.getByLabel("Rendered Markdown source")).not.toContainText("Delayed save draft");
  });

  test("external edits produce a recoverable conflict without losing the local draft @write", async ({ page }) => {
    const fixtureFile = path.join(fixtureVaultPath, "Dashboard.md");
    const originalSource = fs.readFileSync(fixtureFile, "utf8");
    const externalSource = "# External source\n\nChanged outside Dashboard.\n";

    try {
      writeFixtureDashboardConfig({ piChatEnabled: true });
      await page.goto("/");
      const dashboardFile = page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Dashboard\.md/ });
      await dashboardFile.click();
      const yamlContextBeforeConflict = await page.getByLabel("Note YAML").textContent();
      await page.getByRole("button", { name: "Source" }).click();
      const localDraft = `${Array.from({ length: 100 }, (_, index) => `Line ${index + 1}`).join("\n")}\nKeep this text.`;
      await replaceEditorSource(page, localDraft);
      const editor = page.locator(".cm-editor");
      await editor.evaluate((element) => element.setAttribute("data-conflict-editor", "persistent"));
      const scroller = page.locator(".cm-scroller");
      await scroller.evaluate((element) => {
        (element as HTMLElement).style.height = "300px";
        (element as HTMLElement).style.overflow = "auto";
        element.scrollTop = 500;
      });
      await page.locator(".cm-content").click({ position: { x: 160, y: 240 } });
      await page.keyboard.type("CONFLICT-STATE");
      await page.keyboard.press("Shift+ArrowLeft");
      await scroller.evaluate((element) => {
        element.scrollTop = 500;
      });
      fs.writeFileSync(fixtureFile, externalSource, "utf8");

      await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
      await expect(page.getByRole("alert")).toContainText("Source changed externally. Your draft is retained.");
      await expect(page.getByLabel("Source Markdown source")).toContainText("CONFLICT-STATE");
      await expect(page.locator('.cm-editor[data-conflict-editor="persistent"]')).toHaveCount(1);
      await expect(page.locator(".cm-content")).toBeFocused();
      await expect(page.getByRole("button", { name: "Source", exact: true })).toHaveAttribute("aria-pressed", "true");
      expect(await page.evaluate(() => window.getSelection()?.toString())).toBe("E");
      expect(await scroller.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
      await expect(page.getByLabel("Note title")).toHaveValue("Dashboard");
      await expect(page.getByLabel("Note YAML")).toHaveText(yamlContextBeforeConflict ?? "");
      await expect(dashboardFile).toHaveAttribute("aria-current", "true");
      await expect(
        page.getByText("Context: saved file Dashboard.md; unsaved edits are not sent"),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
      await page.setViewportSize({ width: 390, height: 844 });
      const reloadBox = await page.getByRole("button", { name: "Reload source" }).boundingBox();
      expect(reloadBox).not.toBeNull();
      expect(reloadBox!.height).toBeGreaterThanOrEqual(44);
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.keyboard.press(process.platform === "darwin" ? "Meta+z" : "Control+z");
      await expect(page.getByLabel("Source Markdown source")).not.toContainText("CONFLICT-STATE");
      await page.keyboard.press(process.platform === "darwin" ? "Meta+Shift+z" : "Control+y");
      await expect(page.getByLabel("Source Markdown source")).toContainText("CONFLICT-STATE");

      await page.getByRole("button", { name: "Reload source" }).click();
      const discardDialog = page.getByRole("dialog", { name: "Unsaved Changes" });
      await expect(discardDialog).toContainText("reload the source from disk");
      await discardDialog.getByRole("button", { name: "Keep Editing" }).click();
      await expect(page.getByLabel("Source Markdown source")).toContainText("CONFLICT-STATE");
      await expect(page.getByRole("alert")).toContainText("Source changed externally");
      await expect(
        page.getByText("Context: saved file Dashboard.md; unsaved edits are not sent"),
      ).toBeVisible();

      await page.getByRole("button", { name: "Reload source" }).click();
      await discardDialog.getByRole("button", { name: "Discard Changes" }).click();
      await expect(page.getByLabel("Source Markdown source")).toContainText("Changed outside Dashboard.");
      await expect(page.getByLabel("Source Markdown source")).not.toContainText("CONFLICT-STATE");
      await expect(page.getByText("Reloaded Dashboard.md")).toBeVisible();
      await expect(page.getByText("Context: saved file Dashboard.md", { exact: true })).toBeVisible();
    } finally {
      fs.writeFileSync(fixtureFile, originalSource, "utf8");
    }
  });

  test("retains the draft and retries an accepted reload that initially fails @write", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: /Dashboard\.md/ })
      .click();

    await page.route("**/api/notes/write", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        status: 409,
        body: JSON.stringify({ error: "note_version_conflict" }),
      });
    });
    await replaceEditorSource(page, "# Draft retained through reload failure\n");
    await page.keyboard.press(process.platform === "darwin" ? "Meta+s" : "Control+s");
    await expect(page.getByRole("button", { name: "Reload source" })).toBeVisible();

    let readAttempts = 0;
    await page.route("**/api/notes/read?path=Dashboard.md*", async (route) => {
      readAttempts += 1;
      if (readAttempts === 1) {
        await route.fulfill({
          contentType: "application/json",
          status: 500,
          body: JSON.stringify({ error: "Simulated reload failure" }),
        });
        return;
      }
      await route.continue();
    });

    await page.getByRole("button", { name: "Reload source" }).click();
    await page
      .getByRole("dialog", { name: "Unsaved Changes" })
      .getByRole("button", { name: "Discard Changes" })
      .click();
    await expect(page.getByRole("alert")).toContainText("500 Internal Server Error");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText(
      "Draft retained through reload failure",
    );

    await replaceEditorSource(page, "# Edited while reload remains unavailable\n");
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(page.getByLabel("Rendered Markdown source")).toContainText(
      "Edited while reload remains unavailable",
    );

    await page.getByRole("button", { name: "Retry" }).click();
    const retryDiscardDialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(retryDiscardDialog).toContainText("reload the source from disk");
    await retryDiscardDialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(page.getByLabel("Rendered Markdown source")).toContainText(
      "Edited while reload remains unavailable",
    );
    await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
    expect(readAttempts).toBe(1);

    await page.getByRole("button", { name: "Retry" }).click();
    await retryDiscardDialog.getByRole("button", { name: "Discard Changes" }).click();
    await expect(page.getByText("Reloaded Dashboard.md")).toBeVisible();
    await expect(page.getByLabel("Rendered Markdown source")).not.toContainText(
      "Edited while reload remains unavailable",
    );
    expect(readAttempts).toBe(2);
  });

  test("dirty rename flushes first and retains the draft when that save conflicts @write", async ({ page }) => {
    const originalPath = path.join(fixtureVaultPath, "Areas", "Alpha.md");
    const renamedPath = path.join(fixtureVaultPath, "Areas", "Alpha Conflict.md");
    const originalSource = fs.readFileSync(originalPath, "utf8");
    const openedResponse = await page.request.get("/api/notes/read?path=Areas%2FAlpha.md");
    const openedNote = (await openedResponse.json()) as { version: string };
    let writePayload: { path?: string; expectedVersion?: string } | undefined;
    page.on("request", (request) => {
      if (request.method() === "PUT" && request.url().includes("/api/notes/write")) {
        writePayload = request.postDataJSON() as typeof writePayload;
      }
    });

    try {
      await page.goto("/");
      await openAreasNote(page, "Alpha\\.md");
      await replaceEditorSource(page, "# Local renamed draft\n");
      fs.writeFileSync(originalPath, "# Externally changed before rename\n", "utf8");

      await page.getByLabel("Note title").fill("Alpha Conflict");
      await page.getByRole("button", { name: "Rename", exact: true }).click();

      await expect(page.getByText("Source changed externally. Your draft is retained.")).toBeVisible();
      await expect(page.getByText("Resolve the pending save before renaming.")).toBeVisible();
      expect(writePayload).toMatchObject({
        path: "Areas/Alpha.md",
        expectedVersion: openedNote.version,
      });
      await expect(page.getByLabel("Rendered Markdown source")).toContainText("Local renamed draft");
      expect(fs.existsSync(renamedPath)).toBe(false);
    } finally {
      if (fs.existsSync(renamedPath)) {
        fs.renameSync(renamedPath, originalPath);
      }
      fs.writeFileSync(originalPath, originalSource, "utf8");
    }
  });

  test("rejects a clean rename after an external edit without enabling a later overwrite @write", async ({ page }) => {
    const originalPath = path.join(fixtureVaultPath, "Areas", "Alpha.md");
    const renamedPath = path.join(fixtureVaultPath, "Areas", "Alpha External.md");
    const originalSource = fs.readFileSync(originalPath, "utf8");
    const externalSource = "# External content before clean rename\n";

    try {
      await page.goto("/");
      await openAreasNote(page, "Alpha\\.md");
      fs.writeFileSync(originalPath, externalSource, "utf8");

      await page.getByLabel("Note title").fill("Alpha External");
      await page.getByRole("button", { name: "Rename", exact: true }).click();

      await expect(page.getByText("Note changed on disk")).toBeVisible();
      expect(fs.existsSync(renamedPath)).toBe(false);
      expect(fs.readFileSync(originalPath, "utf8")).toBe(externalSource);

      await replaceEditorSource(page, "# Local edit after rejected rename\n");
      await page.locator(".cm-content").press(process.platform === "darwin" ? "Meta+s" : "Control+s");
      await expect(page.locator(".save-message")).toContainText("Source changed externally");
      expect(fs.readFileSync(originalPath, "utf8")).toBe(externalSource);
    } finally {
      if (fs.existsSync(renamedPath)) {
        fs.renameSync(renamedPath, originalPath);
      }
      fs.writeFileSync(originalPath, originalSource, "utf8");
    }
  });

  test("rejects an external edit that lands between a dirty flush and rename @write", async ({ page }) => {
    const originalPath = path.join(fixtureVaultPath, "Areas", "Alpha.md");
    const renamedPath = path.join(fixtureVaultPath, "Areas", "Alpha Post Flush.md");
    const originalSource = fs.readFileSync(originalPath, "utf8");
    const externalSource = "# External content after flush\n";
    let renamePayload: { expectedVersion?: string } | undefined;

    await page.route("**/api/notes/rename", async (route) => {
      renamePayload = route.request().postDataJSON() as typeof renamePayload;
      fs.writeFileSync(originalPath, externalSource, "utf8");
      await route.continue();
    });

    try {
      await page.goto("/");
      await openAreasNote(page, "Alpha\\.md");
      await replaceEditorSource(page, "# Locally flushed before rename\n");
      await page.getByLabel("Note title").fill("Alpha Post Flush");
      await page.getByRole("button", { name: "Rename", exact: true }).click();

      await expect(page.getByText("Note changed on disk")).toBeVisible();
      expect(renamePayload?.expectedVersion).toMatch(/^[a-f0-9]{64}$/);
      expect(fs.existsSync(renamedPath)).toBe(false);
      expect(fs.readFileSync(originalPath, "utf8")).toBe(externalSource);
      await expect(page.getByLabel("Rendered Markdown source")).toContainText(
        "Locally flushed before rename",
      );
    } finally {
      if (fs.existsSync(renamedPath)) {
        fs.renameSync(renamedPath, originalPath);
      }
      fs.writeFileSync(originalPath, originalSource, "utf8");
    }
  });

  test("renames the selected note from the title and refreshes the tree @write", async ({ page }) => {
    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");
    const historyLengthBeforeRename = await page.evaluate(() => history.length);

    const titleInput = page.getByLabel("Note title");
    const renamedTitle = `Alpha Renamed ${Date.now()}`;
    await titleInput.fill(renamedTitle);
    await page.getByRole("button", { name: "Rename", exact: true }).click();

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await expect(page.getByText("Renamed.")).toBeVisible();
    expect(new URL(page.url()).searchParams.get("note")).toBe(`Areas/${renamedTitle}.md`);
    expect(await page.evaluate(() => history.length)).toBe(historyLengthBeforeRename);
    await expect(page.getByText(new RegExp(`Renamed Areas/Alpha\\.md to Areas/${renamedTitle}\\.md`))).toBeVisible();
    await expect(notesTree.getByRole("button", { name: new RegExp(`${renamedTitle}\\.md`) })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(
      notesTree.locator("#note-tree-Areas").getByRole("button", { name: "Alpha.md", exact: true }),
    ).toBeHidden();

    await titleInput.fill("Alpha");
    await page.getByRole("button", { name: "Rename", exact: true }).click();
    await expect(
      notesTree.getByRole("button", { name: "Alpha.md Selected note", exact: true }),
    ).toHaveAttribute("aria-current", "true");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Areas/Alpha.md");
    expect(await page.evaluate(() => history.length)).toBe(historyLengthBeforeRename);
  });

  test("does not call rename for a title no-op", async ({ page }) => {
    let renameRequests = 0;
    await page.route("**/api/notes/rename", async (route) => {
      renameRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected no-op rename" });
    });

    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");

    const titleInput = page.getByLabel("Note title");
    await titleInput.fill("Alpha.md");
    await titleInput.press("Enter");

    expect(renameRequests).toBe(0);
    await expect(page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: "Alpha.md Selected note", exact: true })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("cancels title editing without renaming the selected note", async ({ page }) => {
    let renameRequests = 0;
    await page.route("**/api/notes/rename", async (route) => {
      renameRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected cancel rename" });
    });

    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");

    const titleInput = page.getByLabel("Note title");
    await titleInput.fill("Canceled Rename");
    await page.getByRole("button", { name: "Cancel", exact: true }).click();

    await expect(titleInput).toHaveValue("Alpha");
    await expect(page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: "Alpha.md Selected note", exact: true })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(renameRequests).toBe(0);
  });

  test("rejects invalid title input before unsafe rename", async ({ page }) => {
    let renameRequests = 0;
    await page.route("**/api/notes/rename", async (route) => {
      renameRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected invalid rename" });
    });

    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");

    const titleInput = page.getByLabel("Note title");
    await titleInput.fill("Nested/Name");
    await page.getByRole("button", { name: "Rename", exact: true }).click();

    await expect(page.getByText("Note title cannot include path separators.")).toBeVisible();
    await expect(titleInput).toHaveValue("Nested/Name");
    await expect(page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: "Alpha.md Selected note", exact: true })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(renameRequests).toBe(0);
  });

  test("blocks title rename in read-only mode without calling the API", async ({ page }) => {
    let renameRequests = 0;
    await page.route("**/api/notes/rename", async (route) => {
      renameRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected read-only rename" });
    });

    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");

    await page.getByLabel("Note title").fill("Blocked Rename");
    await page.getByRole("button", { name: "Rename", exact: true }).click();

    await expect(page.getByText("Read-only mode blocks renaming.")).toBeVisible();
    await expect(page.getByLabel("Note title")).toHaveValue("Blocked Rename");
    expect(renameRequests).toBe(0);
  });

  test("keeps a colliding rename recoverable @write", async ({ page }) => {
    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");

    await page.getByLabel("Note title").fill("beta");
    await page.getByRole("button", { name: "Rename", exact: true }).click();

    await expect(page.getByText("A note already exists at Areas/beta.md")).toBeVisible();
    await expect(page.getByLabel("Note title")).toHaveValue("beta");
    await expect(page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: "Alpha.md Selected note", exact: true })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("flushes draft content before renaming the selected note @write", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Unsaved rename draft");

    const renamedTitle = `Today Renamed ${Date.now()}`;
    await page.getByLabel("Note title").fill(renamedTitle);
    await page.getByRole("button", { name: "Rename", exact: true }).click();

    await expect(page.getByText("Renamed.")).toBeVisible();
    await expect(page.locator(".cm-content")).toContainText("Unsaved rename draft");
    await expect(page.getByRole("button", { name: "Save" })).toHaveCount(0);
    await expect(notesTree.getByRole("button", { name: new RegExp(`${renamedTitle}\\.md`) })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("keeps long note names identifiable without horizontal overflow @write", async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 760 });
    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");

    const longTitle =
      "alpha note with a deliberately very long descriptive title that should stay readable in dashboard";
    const longTitleInput = page.getByLabel("Note title");
    await longTitleInput.fill(longTitle);
    await longTitleInput.press("Enter");

    await page.getByRole("button", { name: "Open supporting panels" }).click();

    const titleInput = page.getByLabel("Note title");
    const treeButton = page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: new RegExp(`${longTitle}\\.md`) });

    await expect(page.getByText("Renamed.")).toBeVisible();
    await expect(titleInput).toHaveValue(longTitle);
    await expect(treeButton).toBeVisible();
    await expect(treeButton.locator(".tree-label")).toHaveAttribute("title", `${longTitle}.md`);

    const titleIsClipped = await titleInput.evaluate(
      (element) => element.scrollHeight > element.clientHeight + 1,
    );
    const treeLabelIsClipped = await treeButton.locator(".tree-label strong").evaluate(
      (element) => element.scrollHeight > element.clientHeight + 1,
    );
    const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(titleIsClipped).toBe(false);
    expect(treeLabelIsClipped).toBe(false);
    expect(horizontalOverflow).toBe(false);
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
    await expect(page.locator(".cm-content")).toContainText("Selection guard draft");

    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    await page.getByRole("dialog", { name: "Unsaved Changes" }).getByRole("button", { name: "Discard Changes" }).click();
    await expect(notesTree.getByRole("button", { name: /Today\.md/ })).toHaveAttribute("aria-current", "true");
    await expect(page.locator(".cm-content")).not.toContainText("Selection guard draft");
  });

  test("protects an unsaved draft when a Rendered wikilink requests navigation", async ({ page }) => {
    await page.goto("/");
    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const dashboardFile = notesTree.getByRole("button", { name: /Dashboard\.md/ });
    await dashboardFile.click();
    await replaceEditorSource(page, "# Guarded wikilink draft\n\n[[Today]]\n");
    await page.locator(".cm-line").first().click();

    const guardedLink = page.getByRole("link", { name: "Open note Today" });
    await guardedLink.click();
    const dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toContainText("open Today");
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(dashboardFile).toHaveAttribute("aria-current", "true");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("Guarded wikilink draft");
    await expect(guardedLink).toBeFocused();

    await guardedLink.click();
    await dialog.getByRole("button", { name: "Discard Changes" }).click();
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    await expect(page.getByLabel("Rendered Markdown source")).not.toContainText("Guarded wikilink draft");
  });

  test("protects unsaved edits when selecting a search result", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("Search guard draft");

    await page.getByLabel("Search Files").fill("Today");
    const todaySearchResult = page
      .getByRole("navigation", { name: "Search results" })
      .getByRole("button", { name: /^Today Today\.md/ });
    await todaySearchResult.click();

    const dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator(".cm-content")).toContainText("Search guard draft");

    await todaySearchResult.click();
    await page.getByRole("dialog", { name: "Unsaved Changes" }).getByRole("button", { name: "Discard Changes" }).click();
    await expect(page.locator(".cm-content")).not.toContainText("Search guard draft");
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
    expect(new URL(page.url()).searchParams.get("note")).toBe("Today.md");
  });

  test("flushes a writable draft before selecting a search result @write", async ({ page }) => {
    const dashboardFile = path.join(fixtureVaultPath, "Dashboard.md");
    const originalSource = fs.readFileSync(dashboardFile, "utf8");
    const savedDraft = `# Search transition ${Date.now()}\n`;

    try {
      await page.goto("/");
      await page
        .getByRole("navigation", { name: "Markdown notes" })
        .getByRole("button", { name: /Dashboard\.md/ })
        .click();
      await replaceEditorSource(page, savedDraft);
      await page.getByLabel("Search Files").fill("beta");
      await page
        .getByRole("navigation", { name: "Search results" })
        .getByRole("button", { name: /^beta Areas\/beta\.md/ })
        .click();

      await expect(page.getByRole("dialog", { name: "Unsaved Changes" })).toHaveCount(0);
      await expect(page.getByLabel("Note title")).toHaveValue("beta");
      expect(fs.readFileSync(dashboardFile, "utf8")).toBe(savedDraft);
    } finally {
      fs.writeFileSync(dashboardFile, originalSource, "utf8");
    }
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
    await expect(page.locator(".cm-content")).toContainText("Refresh guard draft");

    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Choose Directory" }).click();
    await page.getByRole("dialog", { name: "Choose Directory" }).getByRole("button", { name: "Use Directory" }).click();
    dialog = page.getByRole("dialog", { name: "Unsaved Changes" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("change the active directory");
    await dialog.getByRole("button", { name: "Keep Editing" }).click();
    await expect(page.locator(".cm-content")).toContainText("Refresh guard draft");
  });

  test("flushes and waits before writable refresh and directory changes @write", async ({ page }) => {
    const writeReleases: Array<() => void> = [];
    let writeRequests = 0;
    let refreshRequests = 0;
    let rootSwitchRequests = 0;
    let trackTransitions = false;

    await page.route("**/api/notes/write", async (route) => {
      const index = writeRequests;
      writeRequests += 1;
      await new Promise<void>((resolve) => {
        writeReleases[index] = resolve;
      });
      await route.continue();
    });
    page.on("request", (request) => {
      if (!trackTransitions) return;
      if (request.method() === "GET" && request.url().includes("/api/vault/summary")) {
        refreshRequests += 1;
      }
      if (request.method() === "PUT" && request.url().includes("/api/vault/root")) {
        rootSwitchRequests += 1;
      }
    });

    await page.goto("/");
    await page
      .getByRole("navigation", { name: "Markdown notes" })
      .getByRole("button", { name: /Dashboard\.md/ })
      .click();
    trackTransitions = true;

    await replaceEditorSource(page, "# Writable refresh draft\n");
    await page.getByRole("button", { name: "Refresh" }).click();
    await expect.poll(() => writeRequests).toBe(1);
    expect(refreshRequests).toBe(0);
    writeReleases[0]?.();
    await expect.poll(() => refreshRequests).toBeGreaterThan(0);
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();

    await replaceEditorSource(page, "# Writable directory draft\n");
    await page.getByRole("button", { name: "Open settings" }).click();
    await page
      .getByRole("dialog", { name: "Settings" })
      .getByRole("button", { name: "Choose Directory" })
      .click();
    await page
      .getByRole("dialog", { name: "Choose Directory" })
      .getByRole("button", { name: "Use Directory" })
      .click();
    await expect.poll(() => writeRequests).toBe(2);
    expect(rootSwitchRequests).toBe(0);
    writeReleases[1]?.();
    await expect.poll(() => rootSwitchRequests).toBe(1);
  });

  test("keeps mode switching keyboard accessible and selected note stable", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const dashboardFile = notesTree.getByRole("button", { name: /Dashboard\.md/ });
    await dashboardFile.click();

    const sourceButton = page.getByRole("button", { name: "Source" });
    await sourceButton.focus();
    await expect(sourceButton).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(sourceButton).toHaveAttribute("aria-pressed", "true");
    await expect(dashboardFile).toHaveAttribute("aria-current", "true");
    await expect(page.getByLabel("Note YAML").getByText("created", { exact: true })).toBeVisible();
  });

  test("keeps unsupported Obsidian and plugin syntax literal in Rendered", async ({ page }) => {
    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    const todayFile = notesTree.getByRole("button", { name: /Today\.md/ });
    await todayFile.click();
    await expect(todayFile).toHaveAttribute("aria-current", "true");

    await expect(page.getByLabel("Rendered Markdown source")).toContainText("TABLE file.mtime AS Updated");
    await expect(page.getByLabel("Rendered Markdown source")).toContainText("```dataview");
    await page.getByRole("button", { name: "Source" }).click();
    await expect(page.getByLabel("Source Markdown source")).toContainText("```dataview");
  });

  test("edits Rendered Markdown while preserving the exact Source", async ({ page }) => {
    let writeRequests = 0;
    await page.route("**/api/notes/write", async (route) => {
      writeRequests += 1;
      await route.fulfill({ status: 500, body: "Unexpected write during readable edit" });
    });

    await page.goto("/");

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await notesTree.getByRole("button", { name: /Dashboard\.md/ }).click();
    await page.locator(".cm-content").click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.type("## Readable Heading");
    await page.keyboard.press("Enter");
    await page.keyboard.type("**bold text** and `code text`");
    await page.keyboard.press("Enter");
    await page.keyboard.type("- [ ] readable task");

    await expect(page.locator(".cm-readable-heading").filter({ hasText: "Readable Heading" })).toHaveCount(1);

    await page.getByRole("button", { name: "Source" }).click();
    await expect(page.getByLabel("Source Markdown source")).toContainText("## Readable Heading");
    await expect(page.getByLabel("Source Markdown source")).toContainText("**bold text** and `code text`");
    await expect(page.getByLabel("Source Markdown source")).toContainText("- [ ] readable task");
    expect(writeRequests).toBe(0);
  });

  test("shows one honest editor empty state when no note is selected", async ({ page }) => {
    await page.route("**/api/notes", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: "[]",
      });
    });

    await page.goto("/");

    await expect(page.locator(".markdown-editor-empty")).toContainText("No note selected");
    await expect(page.getByRole("group", { name: "Markdown editing mode" })).toHaveCount(0);
    await expect(page.locator(".cm-editor")).toHaveCount(0);
  });
});
