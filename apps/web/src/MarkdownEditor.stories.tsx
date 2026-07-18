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

export const RenderedReprojectsAfterEditorBlur: Story = {
  args: {
    value: ["caret line", "", "Paragraph with **strong text**."].join("\n"),
  },
  render: (args) => (
    <>
      <button type="button">Outside editor</button>
      <EditorFixture {...args} />
    </>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rendered = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    const view = EditorView.findFromDOM(rendered.closest(".cm-editor") as HTMLElement)!;
    const strongFrom = view.state.doc.toString().indexOf("strong text");

    view.dispatch({ selection: { anchor: strongFrom } });
    view.focus();
    await waitFor(() => expect(rendered.querySelector(".cm-readable-strong")).toBeNull());
    await expect(rendered).toHaveTextContent("**strong text**");

    await userEvent.click(canvas.getByRole("button", { name: "Outside editor" }));
    await expect(rendered).not.toHaveFocus();
    await waitFor(() => expect(rendered.querySelector(".cm-readable-strong")).not.toBeNull());
  },
};

const tableMarkdown = [
  "caret line",
  "",
  "| Name | Status | Score |",
  "| :--- | :---: | ---: |",
  "| Alpha \\| Beta | **Ready** [[Today|Ready]] | 42 |",
  "| Gamma | Waiting | 7 |",
  String.raw`| Parity 1 | \| | 1 |`,
  String.raw`| Parity 3 | \\\| | 3 |`,
  String.raw`| Parity 5 | \\\\\| | 5 |`,
  "",
  "| malformed | table |",
  "| --- |",
].join("\n");

function exactEditorSource(canvasElement: HTMLElement): string {
  const editor = canvasElement.querySelector<HTMLElement>(".cm-editor");
  return EditorView.findFromDOM(editor!)?.state.doc.toString() ?? "";
}

export const RenderedTables: Story = {
  args: {
    value: tableMarkdown,
    resolveWikilink: (wikilink) => ({
      status: "resolved",
      path: "Today.md",
      displayText: wikilink.displayText,
      fragment: wikilink.fragment,
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rendered = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    await waitFor(() => expect(rendered.querySelectorAll(".cm-readable-table-row")).toHaveLength(6));
    const rows = Array.from(rendered.querySelectorAll<HTMLElement>(".cm-readable-table-row"));
    await expect(rows.every((row) => row.querySelector(".cm-widgetBuffer") === null)).toBe(true);
    await expect(rows[1].querySelector(".cm-readable-table-source")).toHaveTextContent(
      "| Alpha \\| Beta | **Ready** [[Today|Ready]] | 42 |",
    );
    await expect(rows[1]).toHaveAttribute(
      "aria-label",
      "| Alpha \\| Beta | **Ready** [[Today|Ready]] | 42 |",
    );
    await expect(rows[1].querySelector(".cm-readable-table-source"))
      .toHaveAttribute("aria-hidden", "true");
    const tracks = rows.map((row) => window.getComputedStyle(row).gridTemplateColumns);
    await expect(new Set(tracks).size).toBe(1);
    const headerCells = Array.from(rows[0].querySelectorAll<HTMLElement>(".cm-readable-table-cell"));
    await expect(headerCells).toHaveLength(3);
    await expect(headerCells[0]).toHaveClass("is-left");
    await expect(headerCells[1]).toHaveClass("is-center");
    await expect(headerCells[2]).toHaveClass("is-right");
    await expect(window.getComputedStyle(headerCells[1]).textAlign).toBe("center");
    await expect(window.getComputedStyle(headerCells[2]).textAlign).toBe("right");
    for (const row of rows) {
      const cells = Array.from(row.querySelectorAll<HTMLElement>(".cm-readable-table-cell"));
      const boxes = cells.map((cell) => cell.getBoundingClientRect());
      const rowBox = row.getBoundingClientRect();
      const lineBox = row.closest<HTMLElement>(".cm-line")!.getBoundingClientRect();
      await expect(Math.max(...boxes.map((box) => box.top)) - Math.min(...boxes.map((box) => box.top)))
        .toBeLessThanOrEqual(1);
      await expect(rowBox.height).toBeLessThanOrEqual(48);
      await expect(Math.abs(lineBox.height - rowBox.height)).toBeLessThanOrEqual(1);
      await expect(rowBox.width).toBe(384);
      await expect(boxes.every((box, index) => index === 0 || box.left >= boxes[index - 1].right - 1))
        .toBe(true);
    }
    const headerBoxes = headerCells.map((cell) => cell.getBoundingClientRect());
    const bodyCells = Array.from(rows[1].querySelectorAll<HTMLElement>(".cm-readable-table-cell"));
    const bodyBoxes = bodyCells.map((cell) => cell.getBoundingClientRect());
    await expect(bodyBoxes).toHaveLength(3);
    await expect(bodyCells[0]).toHaveTextContent(/^Alpha \| Beta$/);
    await expect(bodyBoxes.every((box, index) => Math.abs(box.left - headerBoxes[index].left) <= 1))
      .toBe(true);
    await expect(rendered.querySelector(".cm-readable-strong")).toHaveTextContent("Ready");
    await expect(canvas.getByRole("link", { name: "Open note Ready" })).toBeVisible();
    await expect(bodyCells[2]).toHaveTextContent(/^42$/);
    await expect(bodyCells[2].getBoundingClientRect().width).toBeGreaterThan(0);
    const parityRows = rows.slice(3);
    await expect(parityRows[0].querySelectorAll<HTMLElement>(".cm-readable-table-cell")[1])
      .toHaveTextContent(/^\|$/);
    await expect(parityRows[1].querySelectorAll<HTMLElement>(".cm-readable-table-cell")[1])
      .toHaveTextContent(/^\\\|$/);
    await expect(parityRows[2].querySelectorAll<HTMLElement>(".cm-readable-table-cell")[1])
      .toHaveTextContent(/^\\\\\|$/);
    await expect(parityRows[1]).toHaveAttribute("aria-label", String.raw`| Parity 3 | \\\| | 3 |`);
    await expect(exactEditorSource(canvasElement)).toBe(tableMarkdown);
    const syntaxSource = rendered.querySelector<HTMLElement>(".cm-readable-table-syntax-source");
    await expect(syntaxSource).not.toBeNull();
    await expect(syntaxSource).toHaveAttribute("role", "group");
    await expect(syntaxSource).toHaveAttribute("aria-label", "| :--- | :---: | ---: |");

    const view = EditorView.findFromDOM(rendered.closest(".cm-editor") as HTMLElement)!;
    const alphaFrom = tableMarkdown.indexOf("Alpha");
    view.dispatch({ selection: { anchor: alphaFrom }, scrollIntoView: true });
    view.focus();
    const alphaLine = Array.from(rendered.querySelectorAll<HTMLElement>(".cm-line"))
      .find((line) => line.textContent?.includes("Alpha"))!;
    await waitFor(() => expect(alphaLine).not.toHaveClass("cm-readable-table-row"));
    await expect(alphaLine).toHaveTextContent("| Alpha \\| Beta | **Ready** [[Today|Ready]] | 42 |");
    await expect(rendered).toHaveFocus();
    const editorElement = rendered.closest(".cm-editor") as HTMLElement;
    await waitFor(() => expect(editorElement.querySelector(".cm-cursor-primary")).not.toBeNull());
    await expect(window.getComputedStyle(editorElement.querySelector(".cm-cursor-primary")!).borderLeftWidth)
      .not.toBe("0px");

    view.dispatch({ selection: { anchor: 0, head: view.state.doc.length } });
    await waitFor(() => expect(rendered.querySelectorAll(".cm-readable-table-row")).toHaveLength(0));
    await expect(exactEditorSource(canvasElement)).toBe(tableMarkdown);
    await userEvent.click(canvas.getByRole("button", { name: "Source" }));
    await expect(await canvas.findByRole("textbox", { name: "Source Markdown source" }))
      .toHaveTextContent("| :--- | :---: | ---: |");
    await expect(exactEditorSource(canvasElement)).toBe(tableMarkdown);
    await expect(canvas.getByLabelText("Flush requests")).toHaveTextContent("0");

    await userEvent.click(canvas.getByRole("button", { name: "Rendered" }));
    const prefix = "preface\n";
    view.dispatch({
      changes: { from: 0, insert: prefix },
      selection: { anchor: 0 },
    });
    const shiftedRow = await waitFor(() => {
      const candidate = Array.from(rendered.querySelectorAll<HTMLElement>(".cm-readable-table-row"))
        .find((row) => row.textContent?.includes("Alpha"));
      expect(candidate).toBeTruthy();
      return candidate!;
    });
    await userEvent.click(shiftedRow.querySelector<HTMLElement>(".cm-readable-table-cell")!);
    await waitFor(() => expect(view.state.selection.main.head)
      .toBe(prefix.length + tableMarkdown.indexOf("Alpha")));
    await expect(rendered).toHaveTextContent("| Alpha \\| Beta | **Ready** [[Today|Ready]] | 42 |");
    await expect(canvas.getByLabelText("Flush requests")).toHaveTextContent("0");
  },
};

export const RenderedTableNarrowOverflow: Story = {
  args: {
    value: [
      "caret line",
      "",
      "| One | Two | Three | Four | Five | Six | Seven | Eight |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
      "| alpha | beta | gamma | delta | epsilon | zeta | eta | theta |",
    ].join("\n"),
  },
  parameters: { viewport: { defaultViewport: "mobile1" } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rendered = await canvas.findByRole("textbox", { name: "Rendered Markdown source" });
    const scroller = rendered.closest(".cm-scroller") as HTMLElement;
    await waitFor(() => expect(scroller.scrollWidth).toBeGreaterThan(scroller.clientWidth));
    await expect(canvasElement.ownerDocument.documentElement.scrollWidth)
      .toBeLessThanOrEqual(canvasElement.ownerDocument.documentElement.clientWidth);
    await expect(window.getComputedStyle(canvas.getByRole("button", { name: "Source" })).minHeight)
      .toBe("44px");
    await expect(window.getComputedStyle(canvas.getByRole("button", { name: "Rendered" })).minHeight)
      .toBe("44px");
    await expect(window.getComputedStyle(canvasElement.querySelector(".document")!).maxWidth)
      .toBe("800px");
    const syntaxSource = rendered.querySelector<HTMLElement>(".cm-readable-table-syntax-source");
    await expect(syntaxSource).not.toBeNull();
    await expect(syntaxSource).not.toHaveAttribute("aria-hidden", "true");
    rendered.focus();
    await expect(rendered).toHaveFocus();
    await expect(exactEditorSource(canvasElement)).toBe([
      "caret line",
      "",
      "| One | Two | Three | Four | Five | Six | Seven | Eight |",
      "| --- | --- | --- | --- | --- | --- | --- | --- |",
      "| alpha | beta | gamma | delta | epsilon | zeta | eta | theta |",
    ].join("\n"));
    await expect(canvas.getByLabelText("Flush requests")).toHaveTextContent("0");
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
    view!.focus();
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
