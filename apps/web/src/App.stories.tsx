import type { Meta, StoryObj } from "@storybook/react-vite";
import { http, HttpResponse } from "msw";
import { expect, userEvent, within } from "storybook/test";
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
  },
};
