import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { App } from "../App.js";
import { dashboardHandlers } from "../storyFixtures.js";

const meta = {
  title: "Comparison/Workbench",
  component: App,
  parameters: {
    controls: { disable: true },
    comparison: { app: "Dashboard" },
  },
} satisfies Meta<typeof App>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  parameters: { msw: { handlers: dashboardHandlers() } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByDisplayValue("Project Atlas")).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  parameters: {
    viewport: { defaultViewport: "mobile1" },
    msw: { handlers: dashboardHandlers() },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByDisplayValue("Project Atlas")).toBeVisible();
    await expect(canvas.getByRole("main")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Open supporting panels" }));
    const drawer = await canvas.findByRole("dialog", { name: "Supporting panels" });
    await expect(within(drawer).getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
  },
};

export const FileBrowser: Story = {
  parameters: { msw: { handlers: dashboardHandlers() } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByDisplayValue("Project Atlas")).toBeVisible();
    await expect(await canvas.findByRole("searchbox", { name: "Search Files" })).toBeVisible();
    await expect(canvas.getByRole("navigation", { name: "Markdown notes" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: /Project Atlas/ })).toHaveAttribute(
      "aria-current",
      "true",
    );
  },
};

export const Empty: Story = {
  parameters: { msw: { handlers: dashboardHandlers({ notes: [], plugins: [] }) } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect((await canvas.findAllByText("No note selected"))[0]).toBeVisible();
  },
};

export const Error: Story = {
  parameters: {
    viewport: {
      defaultViewport: "comparisonError",
      options: {
        comparisonError: {
          name: "Comparison error",
          styles: { width: "1000px", height: "700px" },
          type: "tablet",
        },
      },
    },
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
    const alert = await canvas.findByRole("alert");
    await expect(alert).toHaveTextContent("503 Service Unavailable");
    await expect(Number.parseFloat(getComputedStyle(alert).paddingLeft)).toBeGreaterThanOrEqual(60);
    await expect(canvas.getByText("Local API unavailable")).toBeVisible();
  },
};
