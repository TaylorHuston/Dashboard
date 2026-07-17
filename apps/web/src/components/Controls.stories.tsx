import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import { Button } from "./Button/Button.js";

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
      <output aria-label="Form submissions">{formSubmissions}</output>
      <output aria-label="Pending activations">{pendingActivations}</output>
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
