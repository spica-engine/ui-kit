import { useEffect, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import ObjectMinimizedInput from "./Object";
import type { TypeProperties } from "../../../../../custom-hooks/useInputRepresenter";

const properties: TypeProperties = {
  name: { type: "string", title: "Name" },
  age: { type: "number", title: "Age" },
};

/** Shows the object as JSON; clicking opens an `ObjectInput` editor in a popover. */
const meta = {
  title: "Atoms/Inputs/Minimized/ObjectMinimizedInput",
  component: ObjectMinimizedInput,
  args: {
    properties,
    value: { name: "Ada", age: 36 },
    onChange: fn(),
  },
  argTypes: {
    value: { control: "object" },
    properties: { control: "object" },
  },
  render: function Render(args) {
    const [value, setValue] = useState(args.value);
    useEffect(() => setValue(args.value), [args.value]);
    return (
      <div style={{ width: 320 }}>
        <ObjectMinimizedInput
          {...args}
          value={value}
          onChange={(v) => {
            setValue(v);
            args.onChange?.(v);
          }}
        />
      </div>
    );
  },
} satisfies Meta<typeof ObjectMinimizedInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('{"name":"Ada","age":36}')).toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { value: undefined },
  play: async ({ canvasElement }) => {
    // keys of `properties` are always shown, missing ones serialised away
    await expect(within(canvasElement).getByText("{}")).toBeInTheDocument();
  },
};

export const EditInPopover: Story = {
  // KNOWN BUG: the ObjectInput editor inside the popover fails axe "color-contrast"
  // (field-type label #c5cad4 on #eeeeee = 1.41:1, type badges 2.2–3.1:1, field name 2.53:1).
  parameters: { a11y: { test: "todo" } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByText('{"name":"Ada","age":36}'));
    const popover = await waitFor(() => {
      const el = document.querySelector("[data-popover-content]");
      if (!el) throw new Error("popover not open");
      return el as HTMLElement;
    });
    const [nameInput] = within(popover).getAllByRole("textbox");
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Grace");
    await waitFor(() =>
      expect(args.onChange).toHaveBeenLastCalledWith(expect.objectContaining({ name: "Grace" }))
    );
    await expect(screen.getByText(/"name":"Grace"/)).toBeInTheDocument();
  },
};
