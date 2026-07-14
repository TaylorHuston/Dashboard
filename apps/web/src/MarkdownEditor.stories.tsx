import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, within } from "storybook/test";
import { MarkdownEditor } from "./MarkdownEditor.js";
import { sampleMarkdown } from "./storyFixtures.js";

const meta = {
  title: "Markdown/Editor",
  component: MarkdownEditor,
  args: {
    value: sampleMarkdown,
    onChange: fn(),
  },
  decorators: [
    (Story) => (
      <div className="editor-shell" style={{ minHeight: "32rem" }}>
        <div className="document">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof MarkdownEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Raw: Story = {
  args: { presentationMode: "raw" },
  play: async ({ canvasElement }) => {
    const editor = await within(canvasElement).findByRole("textbox", { name: "Raw Markdown source" });
    await expect(editor).toHaveTextContent("Project Atlas");
  },
};

export const RenderedEditing: Story = {
  args: { presentationMode: "rendered" },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".cm-rendered-heading")).not.toBeNull();
    await expect(canvasElement.querySelector(".cm-task-checkbox")).not.toBeNull();
  },
};
