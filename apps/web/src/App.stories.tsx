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

const intermediateViewport = {
  defaultViewport: "intermediate",
  options: {
    intermediate: {
      name: "Intermediate workbench",
      styles: { width: "900px", height: "800px" },
      type: "tablet",
    },
  },
};

function contrastRatio(foreground: string, background: string) {
  const luminance = (color: string) => {
    const channels = color.match(/\d+/g)?.slice(0, 3).map(Number) ?? [];
    const linear = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    const [red = 0, green = 0, blue = 0] = linear;
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
}

function piDisableWhileStreamingHandlers() {
  const plugin = {
    id: "core.pi-chat",
    name: "Pi Chat",
    enabled: true,
    capabilities: ["saved-note-read", "vault-search"],
  };

  return [
    http.put("/api/plugins/core.pi-chat/enabled", async ({ request }) => {
      const payload = await request.json() as { enabled: boolean };
      plugin.enabled = payload.enabled;
      return HttpResponse.json(plugin);
    }),
    ...dashboardHandlers({ plugins: [plugin], streamPiResponse: true }),
  ];
}

export const Ready: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByDisplayValue("Project Atlas")).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
    await expect(canvas.getByText("Loaded 3 notes from local directory")).toBeVisible();

    const refresh = canvas.getByRole("button", { name: "Refresh" });
    const refreshStyle = window.getComputedStyle(refresh);
    await expect(refreshStyle.backgroundColor).toBe("rgb(24, 24, 27)");
    await expect(refreshStyle.borderTopWidth).toBe("0px");

    const storyDocument = canvasElement.ownerDocument;
    await expect(window.getComputedStyle(storyDocument.body).fontFamily).toContain("Geist Variable");
    const loadedFontFamilies = Array.from(storyDocument.fonts).map((font) => font.family);
    await expect(loadedFontFamilies).toContain("Geist Variable");
    await expect(loadedFontFamilies).toContain("Geist Mono Variable");

    const title = canvas.getByLabelText("Note title");
    await userEvent.clear(title);
    await userEvent.type(title, "Project Atlas Renamed");
    const rename = canvas.getByRole("button", { name: "Rename" });
    const cancel = canvas.getByRole("button", { name: "Cancel" });
    const renameStyle = window.getComputedStyle(rename);
    const cancelStyle = window.getComputedStyle(cancel);
    await expect(renameStyle.backgroundColor).toBe("rgb(63, 111, 153)");
    await expect(renameStyle.color).toBe("rgb(255, 255, 255)");
    await expect(renameStyle.borderTopWidth).toBe("0px");
    await expect(contrastRatio(renameStyle.color, renameStyle.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    await expect(cancelStyle.backgroundColor).toBe("rgb(24, 24, 27)");
    await expect(cancelStyle.color).toBe("rgb(244, 244, 245)");
    await expect(cancelStyle.borderTopWidth).toBe("0px");
    await expect(contrastRatio(cancelStyle.color, cancelStyle.backgroundColor)).toBeGreaterThanOrEqual(4.5);
    await userEvent.click(cancel);

    await userEvent.click(canvas.getByRole("button", { name: "Open settings" }));
    const settings = await canvas.findByRole("dialog", { name: "Settings" });
    await expect(settings).toBeVisible();
    await expect(canvas.getAllByText("/fixtures/storybook-vault")[0]).toBeVisible();
    const chooseDirectory = within(settings).getByRole("button", { name: "Choose Directory" });
    const chooseDirectoryStyle = window.getComputedStyle(chooseDirectory);
    await expect(chooseDirectoryStyle.backgroundColor).toBe("rgb(63, 111, 153)");
    await expect(chooseDirectoryStyle.color).toBe("rgb(255, 255, 255)");
    await expect(chooseDirectoryStyle.borderTopWidth).toBe("0px");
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

    const editor = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    await userEvent.click(editor);
    await userEvent.keyboard("{End}{Enter}Read-only fixture draft");

    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();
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

export const SearchLoading: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ searchDelay: "infinite" }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const search = await canvas.findByRole("searchbox", { name: "Search Files" });
    await userEvent.type(search, "reference");
    const loadingStatus = await canvas.findByText("Searching…");
    await expect(loadingStatus).toHaveAttribute("role", "status");
    await expect(loadingStatus).toBeVisible();
  },
};

export const EmptyYaml: Story = {
  parameters: {
    msw: {
      handlers: dashboardHandlers({
        selectedContent: "# Project Atlas\n\nFixture content without frontmatter.",
        yamlProperties: [],
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await expect(canvas.getByText("No YAML properties")).toBeVisible();
    await expect(canvas.getByRole("region", { name: "Markdown editor" })).toBeVisible();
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

export const FailedAutosaveRetry: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ saveError: "Fixture save failure" }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    const editor = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    await userEvent.click(editor);
    await userEvent.keyboard("{End}{Enter}Unsaved fixture draft");

    const saveFailure = await canvas.findByRole("alert");
    await expect(saveFailure).toHaveTextContent("Fixture save failure");
    await expect(window.getComputedStyle(saveFailure).borderLeftWidth).toBe("2px");
    await expect(window.getComputedStyle(saveFailure).borderLeftColor).toBe("rgb(143, 70, 82)");
    await expect(window.getComputedStyle(saveFailure).backgroundColor).toBe("rgb(53, 27, 32)");
    await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();
  },
};

export const ConflictRecovery: Story = {
  parameters: {
    msw: { handlers: dashboardHandlers({ saveConflict: true }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await userEvent.click(canvas.getByRole("button", { name: "Source" }));
    const editor = await canvas.findByRole("textbox", { name: "Source Markdown source" });
    await userEvent.click(editor);
    await userEvent.keyboard("{End}{Enter}Retained conflict draft");

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "Source changed externally. Your draft is retained.",
    );
    await expect(editor).toHaveTextContent("conflict draft");
    const reload = canvas.getByRole("button", { name: "Reload source" });
    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();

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

export const PiReady: Story = {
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
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    await expect(await canvas.findByRole("heading", { name: "Pi Chat" })).toBeVisible();
    const contextStatus = await canvas.findByText("Context: saved file Projects/Project Atlas.md");
    await expect(contextStatus).toHaveAttribute("role", "status");
    await expect(canvas.getByText("Ask about the current note or local Markdown workspace.")).toBeVisible();
    await expect(canvas.getByLabelText("Pi chat prompt")).toBeEnabled();
    await expect(canvas.getByLabelText("Pi chat prompt")).toHaveAttribute("name", "pi-chat-prompt");
    await expect(canvas.getByLabelText("Pi chat prompt")).toHaveAttribute("autocomplete", "off");
    await expect(canvas.getByRole("button", { name: "Send" })).toBeDisabled();
    await expect(canvas.getByRole("main")).toBeVisible();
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
    const abortStyle = window.getComputedStyle(abort);
    await expect(abortStyle.backgroundColor).toBe("rgb(24, 24, 27)");
    await expect(abortStyle.borderTopWidth).toBe("0px");
    await expect(prompt).toBeDisabled();
    await userEvent.click(abort);
    await expect(await canvas.findByText("Response aborted.")).toBeVisible();
  },
};

export const PiDisableWhileStreaming: Story = {
  parameters: {
    msw: { handlers: piDisableWhileStreamingHandlers() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prompt = await canvas.findByLabelText("Pi chat prompt");
    await userEvent.type(prompt, "Summarize this fixture");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));
    await expect(await canvas.findByText("Working")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Open settings" }));
    const settings = await canvas.findByRole("dialog", { name: "Settings" });
    await userEvent.click(within(settings).getByRole("button", { name: "Enabled" }));
    await waitFor(() => expect(within(settings).getByRole("button", { name: "Disabled" })).toBeVisible());
    await userEvent.click(within(settings).getByRole("button", { name: "Close settings" }));

    await waitFor(() => expect(canvas.queryByRole("heading", { name: "Pi Chat" })).toBeNull());
    await expect(canvas.queryByText("Working")).toBeNull();
  },
};

export const PiFailure: Story = {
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
        piPromptError: "Fixture Pi request failed",
      }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const prompt = await canvas.findByLabelText("Pi chat prompt");
    await userEvent.type(prompt, "Summarize this fixture");
    await userEvent.click(canvas.getByRole("button", { name: "Send" }));

    const failureAlert = await canvas.findByText("Fixture Pi request failed");
    await expect(failureAlert).toHaveAttribute("role", "alert");
    await expect(failureAlert).toBeVisible();
    await expect(prompt).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "Send" })).toBeDisabled();
    await expect(canvas.getByRole("main")).toBeVisible();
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

export const IntermediateFilesOverlay: Story = {
  parameters: {
    viewport: intermediateViewport,
    msw: { handlers: dashboardHandlers() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByDisplayValue("Project Atlas");
    const filesTrigger = canvas.getByRole("button", { name: "Open Files" });
    const contextTrigger = canvas.getByRole("button", { name: "Open Context" });
    await expect(filesTrigger).toHaveAttribute("aria-expanded", "false");
    await expect(contextTrigger).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(filesTrigger);

    const overlay = await canvas.findByRole("dialog", { name: "Files" });
    await expect(within(overlay).getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: "Close Files" })).toHaveLength(1);
    await expect(canvas.getByRole("button", { name: "Close Files" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(contextTrigger).toBeDisabled();
    await expect(canvas.getByRole("main")).toBeVisible();
    await expect(canvas.getByRole("textbox", { name: "Rendered Markdown source" })).toBeVisible();
    await expect(canvasElement.ownerDocument.documentElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.ownerDocument.documentElement.clientWidth,
    );
  },
};

export const IntermediateContextOverlay: Story = {
  parameters: {
    viewport: intermediateViewport,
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
    const filesTrigger = canvas.getByRole("button", { name: "Open Files" });
    const contextTrigger = canvas.getByRole("button", { name: "Open Context" });
    await expect(filesTrigger).toHaveAttribute("aria-expanded", "false");
    await expect(contextTrigger).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(contextTrigger);

    const overlay = await canvas.findByRole("dialog", { name: "Context" });
    await expect(within(overlay).getByRole("heading", { name: "Properties" })).toBeVisible();
    await expect(within(overlay).getByRole("heading", { name: "Pi Chat" })).toBeVisible();
    await expect(canvas.getAllByRole("button", { name: "Close Context" })).toHaveLength(1);
    await expect(canvas.getByRole("button", { name: "Close Context" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(filesTrigger).toBeDisabled();
    await expect(canvas.getByRole("main")).toBeVisible();
    await expect(canvas.getByRole("textbox", { name: "Rendered Markdown source" })).toBeVisible();
    await expect(canvasElement.ownerDocument.documentElement.scrollWidth).toBeLessThanOrEqual(
      canvasElement.ownerDocument.documentElement.clientWidth,
    );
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
