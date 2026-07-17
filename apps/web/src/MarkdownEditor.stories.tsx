import type { Meta, StoryObj } from "@storybook/react-vite";
import { syntaxParserRunning } from "@codemirror/language";
import { StateEffect } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import {
  MarkdownEditor,
  observeRenderedDecorationRefresh,
  type MarkdownEditorProps,
} from "./MarkdownEditor.js";
import { sampleMarkdown } from "./storyFixtures.js";
import { resolveCompleteNoteWikilink } from "./wikilinks.js";

function EditorFixture(props: MarkdownEditorProps) {
  const [value, setValue] = useState(props.value);
  const [flushRequests, setFlushRequests] = useState(0);

  return (
    <div className="editor-shell" style={{ minHeight: "32rem" }}>
      <div className="document">
        <MarkdownEditor
          {...props}
          value={value}
          onChange={setValue}
          onFlush={() => {
            setFlushRequests((count) => count + 1);
            props.onFlush?.();
          }}
        />
        <output className="sr-only" aria-label="Flush requests">
          {flushRequests}
        </output>
      </div>
    </div>
  );
}

const meta = {
  title: "Markdown/Editor",
  component: MarkdownEditor,
  render: (args) => <EditorFixture {...args} />,
  args: {
    value: sampleMarkdown,
    onChange: fn(),
    onFlush: fn(),
    canFlush: true,
    sourceIdentity: "Dashboard.md",
  },
} satisfies Meta<typeof MarkdownEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const RenderedAndSource: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rendered = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    const renderedContent = rendered;
    const renderedEditor = rendered.closest(".cm-editor");
    await expect(renderedContent).not.toBeNull();
    await expect(renderedEditor).not.toBeNull();
    await expect(
      Number.parseFloat(window.getComputedStyle(renderedContent!).lineHeight) /
        Number.parseFloat(window.getComputedStyle(renderedEditor!).fontSize),
    ).toBeCloseTo(1.68, 2);
    await expect(canvas.getByRole("button", { name: "Rendered" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(rendered).toHaveTextContent("Project Atlas");
    await userEvent.click(rendered);
    const renderedView = EditorView.findFromDOM(renderedEditor as HTMLElement);
    renderedView!.dispatch({
      changes: {
        from: renderedView!.state.selection.main.from,
        insert: "draft-marker ",
      },
    });
    await expect(canvas.getByText("Unsaved changes.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Source" }));
    const sourceEditor = await canvas.findByRole("textbox", { name: "Source Markdown source" });
    const sourceContent = sourceEditor;
    const sourceCodeMirror = sourceEditor.closest(".cm-editor");
    await expect(sourceContent).not.toBeNull();
    await expect(sourceCodeMirror).not.toBeNull();
    await expect(
      Number.parseFloat(window.getComputedStyle(sourceContent!).lineHeight) /
        Number.parseFloat(window.getComputedStyle(sourceCodeMirror!).fontSize),
    ).toBeCloseTo(1.4, 2);
    await expect(sourceEditor).toHaveTextContent("draft-marker");
    await userEvent.click(sourceEditor);
    await expect(sourceEditor).toHaveFocus();
    await expect(canvas.getByLabelText("Flush requests")).toHaveTextContent("0");
    await userEvent.keyboard("{Meta>}s{/Meta}");
    await expect(canvas.getByLabelText("Flush requests")).toHaveTextContent("1");
    await userEvent.click(canvas.getByRole("button", { name: "Rendered" }));
    await expect(await canvas.findByRole("textbox", { name: "Rendered Markdown source" })).toHaveTextContent(
      "draft-marker",
    );
  },
};

export const RenderedListsAndTasks: Story = {
  args: {
    value: [
      "caret line",
      "",
      "Setext heading",
      "==============",
      "",
      "***nested bold italic***",
      "",
      "- active bullet",
      "",
      "3) ordered item",
      "",
      "- [ ] pending task",
      "- [x] completed task",
      "- [ ]",
      "1. [x]",
      "",
      "Text <span>**literal inline HTML**</span> tail",
      "[[#unsupported same-note link]]",
      "",
    ].join("\n"),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rendered = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    await expect(rendered.querySelectorAll(".cm-readable-ordered-marker")).toHaveLength(1);
    await expect(rendered.querySelectorAll(".cm-readable-task-marker")).toHaveLength(4);
    await expect(rendered.querySelectorAll(".cm-readable-heading")).toHaveLength(1);
    const nestedStrong = Array.from(rendered.querySelectorAll<HTMLElement>(".cm-readable-strong"))
      .find((element) => element.textContent === "nested bold italic");
    await expect(nestedStrong).not.toBeUndefined();
    await expect(window.getComputedStyle(nestedStrong!).fontStyle).toBe("italic");
    await expect(Number.parseInt(window.getComputedStyle(nestedStrong!).fontWeight, 10))
      .toBeGreaterThanOrEqual(700);
    await expect(rendered).toHaveTextContent("**literal inline HTML**");
    await expect(
      Array.from(rendered.querySelectorAll(".cm-readable-strong"))
        .some((element) => element.textContent === "literal inline HTML"),
    ).toBe(false);
    await expect(rendered).toHaveTextContent("[[#unsupported same-note link]]");
    for (const marker of rendered.querySelectorAll(".cm-readable-marker")) {
      await expect(marker).not.toHaveAttribute("tabindex");
      await expect(marker.querySelector("input, button")).toBeNull();
    }
  },
};

const openWikilink = fn();
const wikilinkNotes = [
  { path: "Today.md", title: "Today" },
  { path: "Areas/Alpha.md", title: "Alpha" },
  { path: "Archive/Alpha.md", title: "Alpha" },
];

export const WikilinkNavigation: Story = {
  args: {
    value: [
      "caret line",
      "",
      "Open [[Today|today note]].",
      "Missing [[Unknown]].",
      "Ambiguous [[Alpha]].",
      "Literal ![[Embed.png]] and [[#Same note]].",
    ].join("\n"),
    resolveWikilink: (wikilink) => resolveCompleteNoteWikilink(wikilink, wikilinkNotes),
    onOpenWikilink: openWikilink,
    wikilinkResolutionKey: "wikilink-story-inventory",
  },
  play: async ({ canvasElement }) => {
    openWikilink.mockClear();
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    const resolved = await canvas.findByRole("link", { name: "Open note today note" });
    await expect(resolved).toHaveTextContent("today note");
    await userEvent.click(resolved);
    await expect(openWikilink).toHaveBeenCalledTimes(1);
    await expect(openWikilink).toHaveBeenLastCalledWith("Today.md");

    resolved.focus();
    await expect(resolved).toHaveFocus();
    await expect(window.getComputedStyle(resolved).outlineStyle).not.toBe("none");
    await userEvent.keyboard("{Enter}");
    await expect(openWikilink).toHaveBeenCalledTimes(2);

    const unavailable = canvas.getByLabelText("Unknown, note not found");
    const ambiguous = canvas.getByLabelText("Alpha, multiple matching notes");
    await expect(unavailable).toHaveAttribute("aria-disabled", "true");
    await expect(ambiguous).toHaveAttribute("aria-disabled", "true");
    await expect(canvas.queryByRole("link", { name: /Unknown|Alpha/ })).toBeNull();
    await expect(editor).toHaveTextContent("![[Embed.png]]");
    await expect(editor).toHaveTextContent("[[#Same note]]");

    const editorElement = editor.closest(".cm-editor");
    const view = EditorView.findFromDOM(editorElement as HTMLElement);
    const targetFrom = view!.state.doc.toString().indexOf("[[Today");
    view!.dispatch({ selection: { anchor: targetFrom + 3 } });
    await waitFor(() => expect(canvas.queryByRole("link", { name: "Open note today note" })).toBeNull());
    await expect(editor).toHaveTextContent("[[Today|today note]]");
    await expect(openWikilink).toHaveBeenCalledTimes(2);
  },
};

export const ReadOnly: Story = {
  args: {
    canFlush: false,
    status: "read-only",
    message: "Read-only mode: saving is unavailable.",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("button", { name: "Save" })).toBeNull();
    await expect(canvas.getByText("Read-only mode: saving is unavailable.")).toBeVisible();
  },
};

export const Conflict: Story = {
  args: {
    status: "conflict",
    message: "Source changed externally. Your draft is retained.",
    onReload: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("draft is retained");
    await expect(canvas.getByRole("button", { name: "Reload source" })).toBeEnabled();
  },
};

export const FailedWithRetry: Story = {
  args: {
    status: "error",
    message: "Disk unavailable",
    onRetry: fn(),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Disk unavailable");
    await expect(canvas.getByRole("button", { name: "Retry" })).toBeEnabled();
    await expect(canvas.queryByRole("button", { name: "Reload source" })).toBeNull();
  },
};

export const LongSource: Story = {
  args: {
    value: Array.from(
      { length: 80 },
      (_, index) => `## Section ${index + 1}\n\nExact source line ${index + 1}.`,
    ).join("\n\n"),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    await expect(editor).toHaveTextContent("Section 1");
    await userEvent.click(canvas.getByRole("button", { name: "Source" }));
    await expect(await canvas.findByRole("textbox", { name: "Source Markdown source" })).toHaveTextContent(
      "Section 1",
    );
  },
};

export const BackgroundParserProgress: Story = {
  args: {
    value: `**${"background parse ".repeat(20_000)}**\ncaret line`,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    const editorElement = editor.closest(".cm-editor");
    await expect(editorElement).not.toBeNull();
    const view = EditorView.findFromDOM(editorElement as HTMLElement);
    await expect(view).not.toBeNull();

    let observedBackgroundTreeAdvance = false;
    view!.dispatch({
      effects: StateEffect.appendConfig.of(
        observeRenderedDecorationRefresh(() => {
          observedBackgroundTreeAdvance = true;
        }),
      ),
      selection: { anchor: view!.state.doc.length },
    });

    await expect(syntaxParserRunning(view!)).toBe(true);
    await waitFor(() => expect(observedBackgroundTreeAdvance).toBe(true), { timeout: 10_000 });
  },
};
