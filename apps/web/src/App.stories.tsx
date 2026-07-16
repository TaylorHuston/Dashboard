import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { App } from "./App.js";
import { dashboardHandlers } from "./storyFixtures.js";

const meta = {
  title: "Application/Workbench",
  component: App,
  parameters: {
    controls: { disable: true },
  },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByDisplayValue("Project Atlas")).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
    await expect(canvas.getByText("Loaded 3 notes from local directory")).toBeVisible();

    const storyDocument = canvasElement.ownerDocument;
    await expect(window.getComputedStyle(storyDocument.body).fontFamily).toContain("Geist Variable");
    const loadedFontFamilies = Array.from(storyDocument.fonts).map((font) => font.family);
    await expect(loadedFontFamilies).toContain("Geist Variable");
    await expect(loadedFontFamilies).toContain("Geist Mono Variable");

    await userEvent.click(canvas.getByRole("button", { name: "Open settings" }));
    await expect(await canvas.findByRole("dialog", { name: "Settings" })).toBeVisible();
    await expect(canvas.getAllByText("/fixtures/storybook-vault")[0]).toBeVisible();
  },
};

export const ReadOnly: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ readonly: true }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByDisplayValue("Project Atlas")).toBeVisible();
    await expect(canvas.getByText("read-only")).toBeVisible();

    const editor = await canvas.findByRole("textbox", { name: "Readable Markdown source" });
    await userEvent.click(editor);
    await userEvent.keyboard("{End}{Enter}Read-only fixture draft");

    await expect(await canvas.findByRole("button", { name: "Save" })).toBeDisabled();
    const unavailable = canvas.getByText("Read-only mode: saving is unavailable.");
    await expect(unavailable).toBeVisible();
    await expect(window.getComputedStyle(unavailable).borderLeftWidth).toBe("2px");
    await expect(window.getComputedStyle(unavailable).backgroundColor).toBe("rgb(51, 37, 22)");
  },
};

export const NoSelection: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ notes: [], plugins: [] }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect((await canvas.findAllByText("No note selected"))[0]).toBeVisible();
    await expect(
      within(canvas.getByRole("navigation", { name: "Markdown notes" })).queryAllByRole("button"),
    ).toHaveLength(0);

    await userEvent.click(canvas.getByRole("button", { name: "Open settings" }));
    const settings = await canvas.findByRole("dialog", { name: "Settings" });
    await expect(within(settings).getByRole("button", { name: "Disabled" })).toBeDisabled();
  },
};

export const SearchResults: Story = {
  parameters: {
    msw: {
      handlers: dashboardHandlers({
        searchResults: [
          {
            path: "Projects/Reference Notes.md",
            title: "Reference Notes",
            snippet: "A deterministic search result from the fixture.",
            mtimeIso: "2026-07-13T20:30:00.000Z",
          },
        ],
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const search = await canvas.findByRole("searchbox", { name: "Search Files" });
    await userEvent.type(search, "reference");
    await expect(await canvas.findByRole("navigation", { name: "Search results" })).toBeVisible();
    await expect(await canvas.findByRole("button", { name: /Reference Notes/ })).toBeVisible();
  },
};

export const SearchNoResults: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ searchResults: [] }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole("searchbox", { name: "Search Files" }), "missing");
    await expect(await canvas.findByText("No matching notes.")).toBeVisible();
  },
};

export const SearchError: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ searchError: "Fixture search unavailable" }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole("searchbox", { name: "Search Files" }), "error");
    await expect((await canvas.findAllByText("Fixture search unavailable"))[1]).toBeVisible();
  },
};

export const InvalidYaml: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ yamlParseError: "Unexpected sequence indentation" }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("YAML error")).toBeVisible();
    await expect(canvas.getByText("Unexpected sequence indentation")).toBeVisible();
  },
};

export const DirtySaveFailure: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ saveError: "Fixture save failure" }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    const editor = await canvas.findByRole("textbox", { name: "Readable Markdown source" });
    await userEvent.click(editor);
    await userEvent.keyboard("{End}{Enter}Unsaved fixture draft");

    const save = await canvas.findByRole("button", { name: "Save" });
    await expect(save).toBeVisible();
    await expect(window.getComputedStyle(save).backgroundColor).toBe("rgb(63, 111, 153)");
    await expect(window.getComputedStyle(save).color).toBe("rgb(255, 255, 255)");
    await userEvent.click(save);
    const saveFailure = await canvas.findByRole("alert");
    await expect(saveFailure).toHaveTextContent("Fixture save failure");
    await expect(window.getComputedStyle(saveFailure).borderLeftWidth).toBe("2px");
    await expect(window.getComputedStyle(saveFailure).borderLeftColor).toBe("rgb(143, 70, 82)");
    await expect(window.getComputedStyle(saveFailure).backgroundColor).toBe("rgb(53, 27, 32)");
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
  },
};

export const ConflictRecovery: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ saveConflict: true }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await userEvent.click(canvas.getByRole("button", { name: "Raw" }));
    const editor = await canvas.findByRole("textbox", { name: "Raw Markdown source" });
    await userEvent.click(editor);
    await userEvent.keyboard("{End}{Enter}Retained conflict draft");
    await userEvent.click(await canvas.findByRole("button", { name: "Save" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Source changed externally. Your draft is retained.",
    );
    await expect(editor).toHaveTextContent("conflict draft");
    const reload = canvas.getByRole("button", { name: "Reload source" });
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();

    await userEvent.click(reload);
    let dialog = await canvas.findByRole("dialog", { name: "Unsaved Changes" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep Editing" }));
    await expect(editor).toHaveTextContent("conflict draft");

    await userEvent.click(canvas.getByRole("button", { name: "Reload source" }));
    dialog = await canvas.findByRole("dialog", { name: "Unsaved Changes" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Discard Changes" }));
    await expect(editor).not.toHaveTextContent("conflict draft");
  },
};

export const PiUnavailable: Story = {
  parameters: {
    msw: {
      handlers: dashboardHandlers({
        plugins: [
          {
            id: "core.pi-chat",
            name: "Pi Chat",
            enabled: true,
            capabilities: ["saved-note-read", "vault-search"],
          },
        ],
        piAgentStatus: {
          pluginId: "core.pi-chat",
          available: false,
          running: false,
          message: "Fixture Pi provider unavailable",
        },
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Fixture Pi provider unavailable")).toBeVisible();
    await expect(canvas.getByLabelText("Pi chat prompt")).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Send" })).toBeDisabled();
  },
};

export const PiStreaming: Story = {
  parameters: {
    msw: {
      handlers: dashboardHandlers({
        plugins: [
          {
            id: "core.pi-chat",
            name: "Pi Chat",
            enabled: true,
            capabilities: ["saved-note-read", "vault-search"],
          },
        ],
        streamPiResponse: true,
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prompt = await canvas.findByLabelText("Pi chat prompt");
    await userEvent.type(prompt, "Summarize this fixture");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));

    const abort = await canvas.findByRole("button", { name: "Abort" });
    await expect(abort).toBeVisible();
    await expect(prompt).toBeDisabled();
    await userEvent.click(abort);
    await expect(await canvas.findByText("Response aborted.")).toBeVisible();
  },
};

export const ServiceUnavailable: Story = {
  parameters: {
    msw: {
      handlers: [
        http.get("/api/vault/summary", () =>
          HttpResponse.json({ error: "Fixture service unavailable" }, { status: 503 }),
        ),
        ...dashboardHandlers(),
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("503 Service Unavailable")).toBeVisible();
    await expect(canvas.getByText("Local API unavailable")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Open settings" }));
    const settings = await canvas.findByRole("dialog", { name: "Settings" });
    await expect(within(settings).getByRole("button", { name: "Choose Directory" })).toBeDisabled();
  },
};

export const MobileFilesDrawer: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: { handlers: dashboardHandlers() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await userEvent.click(canvas.getByRole("button", { name: "Open supporting panels" }));
    const drawer = await canvas.findByRole("dialog", { name: "Supporting panels" });
    await expect(within(drawer).getByRole("tab", { name: "Files" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(within(drawer).getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
  },
};

export const MobileContextDrawer: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: {
      handlers: dashboardHandlers({
        plugins: [
          {
            id: "core.pi-chat",
            name: "Pi Chat",
            enabled: true,
            capabilities: ["saved-note-read", "vault-search"],
          },
        ],
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await userEvent.click(canvas.getByRole("button", { name: "Open supporting panels" }));
    const drawer = await canvas.findByRole("dialog", { name: "Supporting panels" });
    const contextTab = within(drawer).getByRole("tab", { name: "Context" });
    await userEvent.click(contextTab);
    await expect(contextTab).toHaveAttribute("aria-selected", "true");
    await waitFor(async () => {
      await expect(within(drawer).getByRole("heading", { name: "Properties" })).toBeVisible();
      await expect(within(drawer).getByRole("heading", { name: "Pi Chat" })).toBeVisible();
    });
  },
};

export const MobileDrawerClosed: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: { handlers: dashboardHandlers() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await expect(canvas.getByRole("button", { name: "Open supporting panels" })).toBeVisible();
    await expect(canvas.queryByRole("dialog", { name: "Supporting panels" })).toBeNull();
  },
};

export const MobileContextNoSelection: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: {
      handlers: dashboardHandlers({
        notes: [],
        plugins: [
          {
            id: "core.pi-chat",
            name: "Pi Chat",
            enabled: true,
            capabilities: ["saved-note-read", "vault-search"],
          },
        ],
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText("No note selected");
    await userEvent.click(canvas.getByRole("button", { name: "Open supporting panels" }));
    const drawer = await canvas.findByRole("dialog", { name: "Supporting panels" });
    await userEvent.click(within(drawer).getByRole("tab", { name: "Context" }));
    await expect(within(drawer).getAllByText("No note selected")).not.toHaveLength(0);
  },
};

export const MobileContextInvalidYaml: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: { handlers: dashboardHandlers({ yamlParseError: "Unexpected sequence indentation" }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await userEvent.click(canvas.getByRole("button", { name: "Open supporting panels" }));
    const drawer = await canvas.findByRole("dialog", { name: "Supporting panels" });
    const contextTab = within(drawer).getByRole("tab", { name: "Context" });
    await userEvent.click(contextTab);
    await expect(contextTab).toHaveAttribute("aria-selected", "true");
    await waitFor(async () => {
      await expect(within(drawer).getByText("Unexpected sequence indentation")).toBeVisible();
    });
  },
};

export const MobilePiUnavailable: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: {
      handlers: dashboardHandlers({
        plugins: [
          {
            id: "core.pi-chat",
            name: "Pi Chat",
            enabled: true,
            capabilities: ["saved-note-read", "vault-search"],
          },
        ],
        piAgentStatus: {
          pluginId: "core.pi-chat",
          available: false,
          running: false,
          message: "Fixture Pi provider unavailable",
        },
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await userEvent.click(canvas.getByRole("button", { name: "Open supporting panels" }));
    const drawer = await canvas.findByRole("dialog", { name: "Supporting panels" });
    const contextTab = within(drawer).getByRole("tab", { name: "Context" });
    await userEvent.click(contextTab);
    await expect(contextTab).toHaveAttribute("aria-selected", "true");
    await waitFor(async () => {
      await expect(within(drawer).getByText("Fixture Pi provider unavailable")).toBeVisible();
    });
    await expect(within(drawer).getByLabelText("Pi chat prompt")).toBeDisabled();
  },
};

export const MobilePiStreaming: Story = {
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: {
      handlers: dashboardHandlers({
        plugins: [
          {
            id: "core.pi-chat",
            name: "Pi Chat",
            enabled: true,
            capabilities: ["saved-note-read", "vault-search"],
          },
        ],
        streamPiResponse: true,
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await userEvent.click(canvas.getByRole("button", { name: "Open supporting panels" }));
    const drawer = await canvas.findByRole("dialog", { name: "Supporting panels" });
    await userEvent.click(within(drawer).getByRole("tab", { name: "Context" }));
    const prompt = within(drawer).getByLabelText("Pi chat prompt");
    await userEvent.type(prompt, "Summarize this fixture");
    await userEvent.click(within(drawer).getByRole("button", { name: "Send" }));
    await expect(await within(drawer).findByRole("button", { name: "Abort" })).toBeVisible();
  },
};
