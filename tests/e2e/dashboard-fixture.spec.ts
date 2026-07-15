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

function writeFixtureDashboardConfig({
  piChatEnabled = false,
  sidebarLayout = defaultSidebarLayout,
}: {
  piChatEnabled?: boolean;
  sidebarLayout?: typeof defaultSidebarLayout;
} = {}) {
  const dashboardDirectory = path.join(fixtureVaultPath, ".dashboard");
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

async function openAreasNote(page: Page, fileName: string) {
  await expect(page.getByText(/Loaded \d+ notes from local directory/)).toBeVisible();

  const mobileDrawerTrigger = page.getByRole("button", { name: "Open supporting panels" });
  if (await mobileDrawerTrigger.isVisible()) {
    await mobileDrawerTrigger.click();
  }

  const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
  const areasToggle = notesTree.getByRole("button", { name: /Areas/ });
  const fileButton = notesTree.getByRole("button", { name: new RegExp(fileName) });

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
      .toBe("rgb(63, 63, 70)");
    const sendBox = await send.boundingBox();
    expect(sendBox).not.toBeNull();
    await page.mouse.move(sendBox!.x + sendBox!.width / 2, sendBox!.y + sendBox!.height / 2);
    await page.mouse.down();
    await expect
      .poll(() => send.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe("rgb(35, 48, 61)");
    await page.mouse.up();

    const abort = rightbar.getByRole("button", { name: "Abort" });
    await expect(abort).toBeVisible();
    await abort.hover();
    await expect
      .poll(() => abort.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe("rgb(63, 63, 70)");
    const abortBox = await abort.boundingBox();
    expect(abortBox).not.toBeNull();
    await page.mouse.move(abortBox!.x + abortBox!.width / 2, abortBox!.y + abortBox!.height / 2);
    await page.mouse.down();
    await expect
      .poll(() => abort.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe("rgb(35, 48, 61)");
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

    await expect(page.getByRole("complementary", { name: "Note properties" })).toBeHidden();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  });

  test("preserves desktop and intermediate panes while mobile uses an editor-first drawer", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const fileBrowser = page.getByRole("complementary", { name: "File browser" });
    const editor = page.getByRole("region", { name: "Markdown editor" });
    const properties = page.getByRole("complementary", { name: "Note properties" });

    await expect(fileBrowser).toBeVisible();
    await expect(editor).toBeVisible();
    await expect(properties).toBeVisible();

    await page.setViewportSize({ width: 900, height: 720 });
    await expect(fileBrowser).toBeVisible();
    await expect(editor).toBeVisible();
    await expect(properties).toBeHidden();
    await page.getByRole("button", { name: "Collapse file browser" }).click();
    await expect
      .poll(() =>
        page.locator(".app-shell").evaluate((element) => getComputedStyle(element).gridTemplateColumns),
      )
      .toMatch(/^42px /);
    await expect(page.getByRole("button", { name: "Expand file browser" })).toBeVisible();
    await page.getByRole("button", { name: "Expand file browser" }).click();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(fileBrowser).toBeHidden();
    await expect(properties).toBeHidden();
    await expect(editor).toBeVisible();

    const drawerTrigger = page.getByRole("button", { name: "Open supporting panels" });
    await expect(drawerTrigger).toBeVisible();
    await drawerTrigger.click();
    const drawer = page.getByRole("dialog", { name: "Supporting panels" });
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole("tab", { name: "Files" })).toHaveAttribute("aria-selected", "true");
    await expect(drawer.getByRole("navigation", { name: "Markdown notes" })).toBeVisible();

    await drawer.getByRole("button", { name: "Close supporting panels" }).click();
    await expect(drawer).toBeHidden();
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
    await expect(filesTab).toBeFocused();
    await filesTab.press("Shift+Tab");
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
    await expect(page.getByRole("complementary", { name: "File browser" })).toBeVisible();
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

    await replaceEditorSource(page, "# Mobile draft\n");
    await trigger.click();
    drawer = page.getByRole("dialog", { name: "Supporting panels" });
    const areas = drawer.getByRole("button", { name: /Areas/ });
    if ((await areas.getAttribute("aria-expanded")) !== "true") await areas.click();
    await drawer.getByRole("button", { name: /Alpha\.md/ }).click();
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
    await expect(drawer.getByRole("button", { name: /Alpha\.md/ })).toBeFocused();

    await drawer.getByRole("button", { name: /Alpha\.md/ }).click();
    await discardDialog.getByRole("button", { name: "Discard Changes" }).click();
    await expect(drawer).toBeHidden();
    await expect(page.getByLabel("Note title")).toBeFocused();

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

    for (const mode of ["Raw", "Rendered"]) {
      const modeBox = await page.getByRole("button", { name: mode, exact: true }).boundingBox();
      expect(modeBox).not.toBeNull();
      expect(modeBox!.height).toBeGreaterThanOrEqual(44);
    }

    await replaceEditorSource(page, "# Narrow viewport draft\n");
    const saveBox = await page.getByRole("button", { name: "Save" }).boundingBox();
    expect(saveBox).not.toBeNull();
    expect(saveBox!.height).toBeGreaterThanOrEqual(44);

    const triggerBox = await drawerTrigger.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(triggerBox!.width).toBeGreaterThanOrEqual(44);
    expect(triggerBox!.height).toBeGreaterThanOrEqual(44);

    await drawerTrigger.click();
    drawer = page.getByRole("dialog", { name: "Supporting panels" });
    notesTree = drawer.getByRole("navigation", { name: "Markdown notes" });
    const drawerBox = await drawer.boundingBox();
    expect(drawerBox).not.toBeNull();
    expect(drawerBox!.width).toBeLessThanOrEqual(342);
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
    await expect(page.getByLabel("Markdown editor")).toContainText("Dashboard Fixture");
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

    await page.getByRole("button", { name: "Open settings" }).click();
    const settings = page.getByRole("dialog", { name: "Settings" });
    await expect(settings).toContainText(fixtureAlternateVaultPath);
    await expect(settings.locator(".settings-value").filter({ hasText: "alternate-vault/.dashboard/index.sqlite" })).toBeVisible();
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

    await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
    await expect(page.getByText("Read-only mode: saving is unavailable.")).toBeVisible();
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

  test("renames the selected note from the title and refreshes the tree @write", async ({ page }) => {
    await page.goto("/");
    await openAreasNote(page, "Alpha\\.md");

    const titleInput = page.getByLabel("Note title");
    const renamedTitle = `Alpha Renamed ${Date.now()}`;
    await titleInput.fill(renamedTitle);
    await page.getByRole("button", { name: "Rename", exact: true }).click();

    const notesTree = page.getByRole("navigation", { name: "Markdown notes" });
    await expect(page.getByText("Renamed.")).toBeVisible();
    await expect(page.getByText(new RegExp(`Renamed Areas/Alpha\\.md to Areas/${renamedTitle}\\.md`))).toBeVisible();
    await expect(notesTree.getByRole("button", { name: new RegExp(`${renamedTitle}\\.md`) })).toHaveAttribute(
      "aria-current",
      "true",
    );
    await expect(notesTree.getByRole("button", { name: /Alpha\.md/ })).toBeHidden();

    await titleInput.fill("Alpha");
    await page.getByRole("button", { name: "Rename", exact: true }).click();
    await expect(notesTree.getByRole("button", { name: /Alpha\.md/ })).toHaveAttribute("aria-current", "true");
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
    await expect(page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Alpha\.md/ })).toHaveAttribute(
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
    await expect(page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Alpha\.md/ })).toHaveAttribute(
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
    await expect(page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Alpha\.md/ })).toHaveAttribute(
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
    await expect(page.getByRole("navigation", { name: "Markdown notes" }).getByRole("button", { name: /Alpha\.md/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  test("preserves unsaved draft content while renaming the selected note @write", async ({ page }) => {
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
    await expect(page.getByLabel("Markdown editor")).toContainText("Unsaved rename draft");
    await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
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
    await expect(page.getByLabel("Markdown editor")).toContainText("Selection guard draft");

    await notesTree.getByRole("button", { name: /Today\.md/ }).click();
    await page.getByRole("dialog", { name: "Unsaved Changes" }).getByRole("button", { name: "Discard Changes" }).click();
    await expect(notesTree.getByRole("button", { name: /Today\.md/ })).toHaveAttribute("aria-current", "true");
    await expect(page.getByLabel("Markdown editor")).not.toContainText("Selection guard draft");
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
    await expect(page.getByLabel("Markdown editor")).toContainText("Search guard draft");

    await todaySearchResult.click();
    await page.getByRole("dialog", { name: "Unsaved Changes" }).getByRole("button", { name: "Discard Changes" }).click();
    await expect(page.getByLabel("Markdown editor")).not.toContainText("Search guard draft");
    await expect(page.getByLabel("Note title")).toHaveValue("Today");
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

    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("dialog", { name: "Settings" }).getByRole("button", { name: "Choose Directory" }).click();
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
