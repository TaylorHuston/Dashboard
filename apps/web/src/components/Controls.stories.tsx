import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Button } from "./Button/Button.js";
import { IconButton } from "./IconButton/IconButton.js";
import { Textarea } from "./Textarea/Textarea.js";
import { TextField } from "./TextField/TextField.js";

function ButtonContractFixture() {
  const [formSubmissions, setFormSubmissions] = useState(0);
  const [pendingActivations, setPendingActivations] = useState(0);

  return (
    <form
      aria-label="Button contract"
      onSubmit={(event) => {
        event.preventDefault();
        setFormSubmissions((count) => count + 1);
      }}
      style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, padding: 16 }}
    >
      <Button variant="primary">Primary action</Button>
      <Button variant="secondary">Secondary action</Button>
      <Button
        onClick={() => setPendingActivations((count) => count + 1)}
        pending
        pendingLabel="Working…"
      >
        Start work
      </Button>
      <div
        style={{
          display: "flex",
          gap: 12,
          marginInlineStart: 4,
          color: "var(--color-text-secondary)",
          fontSize: "0.75rem",
        }}
      >
        <span style={{ display: "inline-flex", gap: 4 }}>
          <span>Form submissions:</span>
          <output aria-label="Form submissions">{formSubmissions}</output>
        </span>
        <span style={{ display: "inline-flex", gap: 4 }}>
          <span>Pending activations:</span>
          <output aria-label="Pending activations">{pendingActivations}</output>
        </span>
      </div>
    </form>
  );
}

const meta = {
  title: "Components/Controls",
  component: Button,
  parameters: {
    controls: { disable: true },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ButtonContract: Story = {
  render: () => <ButtonContractFixture />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const primary = canvas.getByRole("button", { name: "Primary action" });
    const secondary = canvas.getByRole("button", { name: "Secondary action" });
    const pending = canvas.getByRole("button", { name: "Working…" });

    await userEvent.click(secondary);
    await expect(canvas.getByLabelText("Form submissions")).toHaveTextContent("0");

    await expect(pending).toBeDisabled();
    await expect(pending).toHaveAttribute("aria-busy", "true");
    await userEvent.click(pending);
    await userEvent.click(pending);
    await expect(canvas.getByLabelText("Pending activations")).toHaveTextContent("0");
    await expect(canvas.getByText("Form submissions:")).toBeVisible();
    await expect(canvas.getByText("Pending activations:")).toBeVisible();

    const primaryStyle = window.getComputedStyle(primary);
    const secondaryStyle = window.getComputedStyle(secondary);
    await expect(primaryStyle.backgroundColor).toBe("rgb(63, 111, 153)");
    await expect(primaryStyle.color).toBe("rgb(255, 255, 255)");
    await expect(primaryStyle.borderTopWidth).toBe("0px");
    await expect(secondaryStyle.backgroundColor).toBe("rgb(24, 24, 27)");
    await expect(secondaryStyle.color).toBe("rgb(244, 244, 245)");
    await expect(secondaryStyle.borderTopWidth).toBe("0px");
  },
};

function IconButtonContractFixture() {
  const [formSubmissions, setFormSubmissions] = useState(0);

  return (
    <form
      aria-label="Icon button contract"
      onSubmit={(event) => {
        event.preventDefault();
        setFormSubmissions((count) => count + 1);
      }}
      style={{ display: "flex", alignItems: "center", gap: 8, padding: 16 }}
    >
      <IconButton label="Open settings">
        <span aria-hidden="true">S</span>
      </IconButton>
      <IconButton disabled label="Send message">
        <span aria-hidden="true">→</span>
      </IconButton>
      <IconButton label="Open menu" size="touch">
        <span aria-hidden="true">M</span>
      </IconButton>
      <output aria-label="Icon form submissions">{formSubmissions}</output>
    </form>
  );
}

export const IconButtonContract: Story = {
  render: () => <IconButtonContractFixture />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toolbar = canvas.getByRole("button", { name: "Open settings" });
    const disabled = canvas.getByRole("button", { name: "Send message" });
    const touch = canvas.getByRole("button", { name: "Open menu" });

    await expect(toolbar).toHaveAttribute("title", "Open settings");
    await userEvent.click(toolbar);
    await expect(canvas.getByLabelText("Icon form submissions")).toHaveTextContent("0");
    await expect(disabled).toBeDisabled();
    await expect(toolbar.getBoundingClientRect().width).toBe(32);
    await expect(toolbar.getBoundingClientRect().height).toBe(32);
    await expect(touch.getBoundingClientRect().width).toBe(44);
    await expect(touch.getBoundingClientRect().height).toBe(44);
  },
};

function FieldContractFixture() {
  return (
    <div style={{ display: "grid", gap: 16, maxWidth: 360, padding: 16 }}>
      <TextField
        defaultValue="Dashboard"
        label="Workspace name"
        supportingText="Used in local navigation."
      />
      <TextField defaultValue="Unavailable" disabled label="Disabled field" />
      <TextField defaultValue="invalid" error="Enter a valid value." label="Validated field" />
      <Textarea
        label="Compact notes"
        supportingText="This label remains available to assistive technology."
        visuallyHiddenLabel
      />
    </div>
  );
}

export const FieldContract: Story = {
  render: () => <FieldContractFixture />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const normal = canvas.getByRole("textbox", { name: "Workspace name" });
    const disabled = canvas.getByRole("textbox", { name: "Disabled field" });
    const invalid = canvas.getByRole("textbox", { name: "Validated field" });
    const compact = canvas.getByRole("textbox", { name: "Compact notes" });

    await expect(normal).toHaveAccessibleDescription("Used in local navigation.");
    await expect(normal.getBoundingClientRect().height).toBe(36);
    await expect(disabled).toBeDisabled();
    await expect(invalid).toHaveAttribute("aria-invalid", "true");
    await expect(invalid).toHaveAccessibleDescription("Enter a valid value.");
    await expect(compact).toHaveAccessibleDescription(
      "This label remains available to assistive technology.",
    );
  },
};
