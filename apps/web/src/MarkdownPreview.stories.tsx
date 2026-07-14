import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { MarkdownPreview } from "./MarkdownPreview.js";
import { sampleMarkdown } from "./storyFixtures.js";

const meta = {
  title: "Markdown/Preview",
  component: MarkdownPreview,
  decorators: [
    (Story) => (
      <div className="editor-shell" style={{ minHeight: "32rem" }}>
        <div className="document">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof MarkdownPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const RenderedNote: Story = {
  args: { content: sampleMarkdown, hasNote: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("heading", { name: "Project Atlas" })).toBeVisible();
    await expect(canvas.queryByText("owner: Taylor")).not.toBeInTheDocument();
  },
};

export const EmptyNote: Story = {
  args: { content: "---\nstatus: active\n---\n", hasNote: true },
};

export const NoSelection: Story = {
  args: { content: "", hasNote: false },
};
