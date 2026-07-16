import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import {
  MarkdownEditor,
  type MarkdownEditorProps,
} from "./MarkdownEditor.js";
import { sampleMarkdown } from "./storyFixtures.js";

function EditorFixture(props: MarkdownEditorProps) {
  const [value, setValue] = useState(props.value);
  const [saveRequests, setSaveRequests] = useState(0);

  return (
    <div className="editor-shell" style={{ minHeight: "32rem" }}>
      <div className="document">
        <MarkdownEditor
          {...props}
          value={value}
          onChange={setValue}
          onSave={() => {
            setSaveRequests((count) => count + 1);
            props.onSave?.();
          }}
        />
        <output className="sr-only" aria-label="Save requests">
          {saveRequests}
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
    onSave: fn(),
    canSave: true,
    sourceIdentity: "Dashboard.md",
  },
} satisfies Meta<typeof MarkdownEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ReadableAndRaw: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const readable = await canvas.findByRole("textbox", { name: "Readable Markdown source" });
    await expect(canvas.getByRole("button", { name: "Readable" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(readable).toHaveTextContent("Project Atlas");
    await userEvent.click(readable);
    await userEvent.type(readable, "draft-marker ", { delay: 5 });
    await expect(canvas.getByText("Unsaved changes.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Raw" }));
    const raw = await canvas.findByRole("textbox", { name: "Raw Markdown source" });
    await expect(raw).toHaveTextContent("draft-marker");
    await userEvent.click(raw);
    await expect(raw).toHaveFocus();
    await expect(canvas.getByLabelText("Save requests")).toHaveTextContent("0");
    await userEvent.keyboard("{Meta>}s{/Meta}");
    await expect(canvas.getByLabelText("Save requests")).toHaveTextContent("1");
    await userEvent.click(canvas.getByRole("button", { name: "Readable" }));
    await expect(await canvas.findByRole("textbox", { name: "Readable Markdown source" })).toHaveTextContent(
      "draft-marker",
    );
  },
};

export const ReadableListsAndTasks: Story = {
  args: {
    value: "- active bullet\n\n3) ordered item\n\n- [ ] pending task\n- [x] completed task\n\n[[unsupported wiki link]]\n",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const readable = await canvas.findByRole("textbox", { name: "Readable Markdown source" });
    await expect(readable.querySelectorAll(".cm-readable-ordered-marker")).toHaveLength(1);
    await expect(readable.querySelectorAll(".cm-readable-task-marker")).toHaveLength(2);
    await expect(readable).toHaveTextContent("[[unsupported wiki link]]");
    for (const marker of readable.querySelectorAll(".cm-readable-marker")) {
      await expect(marker).not.toHaveAttribute("tabindex");
      await expect(marker.querySelector("input, button")).toBeNull();
    }
  },
};

export const ReadOnly: Story = {
  args: {
    canSave: false,
    status: "read-only",
    message: "Read-only mode: saving is unavailable.",
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Save" })).toBeDisabled();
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

export const LongSource: Story = {
  args: {
    value: Array.from(
      { length: 80 },
      (_, index) => `## Section ${index + 1}\n\nExact source line ${index + 1}.`,
    ).join("\n\n"),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const editor = await canvas.findByRole("textbox", { name: "Readable Markdown source" });
    await expect(editor).toHaveTextContent("Section 1");
    await userEvent.click(canvas.getByRole("button", { name: "Raw" }));
    await expect(await canvas.findByRole("textbox", { name: "Raw Markdown source" })).toHaveTextContent(
      "Section 1",
    );
  },
};
