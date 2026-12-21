import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import Field, { useField } from "./Field";
import { useFormik } from "formik";
import { formikField, getIn, rhfField } from "./formAdapters";

const meta = {
  title: "Molecules/Field",
  component: Field,
  args: {
    label: "Project name",
    description: "Shown in the sidebar and in API responses.",
    layout: "stacked",
    children: <input placeholder="e.g. Customers" />,
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["stacked", "inline"] },
    children: { control: false },
    icon: { control: "text" },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Label above the control. The label, description and error are wired to the input. */
export const Stacked: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole("textbox", { name: "Project name" });
    await expect(input).toHaveAccessibleDescription("Shown in the sidebar and in API responses.");
    await userEvent.click(canvas.getByText("Project name"));
    await expect(input).toHaveFocus();
  },
};

/** One row: icon and label, a line that grows on focus, then the value. */
export const Inline: Story = {
  args: { layout: "inline", icon: "formatQuoteClose", label: "Title", description: undefined },
  render: (args) => {
    const [empty, setEmpty] = useState("");
    const [filled, setFilled] = useState("Acme");
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Field {...args}>
          <input value={empty} onChange={(e) => setEmpty(e.target.value)} />
        </Field>
        <Field {...args}>
          <input value={filled} onChange={(e) => setFilled(e.target.value)} />
        </Field>
      </div>
    );
  },
  play: async ({ canvasElement }) => {
    const fields = within(canvasElement).getAllByRole("textbox", { name: "Title" });
    await expect(fields).toHaveLength(2);
    // The filled row shows its divider; the empty one only once focused.
    await expect(fields[1].closest("[data-filled]")).not.toBeNull();
    await expect(fields[0].closest("[data-filled]")).toBeNull();
  },
};

export const WithError: Story = {
  args: { required: true, error: "A project with this name already exists." },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole("textbox", { name: /Project name/ });
    await expect(input).toBeInvalid();
    await expect(input).toBeRequired();
    await expect(input).toHaveAccessibleDescription(
      "Shown in the sidebar and in API responses. A project with this name already exists."
    );
  },
};

export const InlineWithError: Story = {
  args: {
    layout: "inline",
    icon: "numericBox",
    label: "Max length",
    description: undefined,
    error: "Must be 0 or more.",
    children: <input type="number" defaultValue={-5} />,
  },
};

export const Textarea: Story = {
  args: {
    label: "Description",
    description: "Markdown is supported.",
    children: <textarea rows={3} />,
  },
};

export const Disabled: Story = {
  args: { disabled: true, children: <input defaultValue="users" /> },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("textbox")).toBeDisabled();
  },
};

/** A label suffix holds badges or small actions. */
export const WithLabelSuffix: Story = {
  args: {
    label: "Endpoint",
    labelSuffix: <span style={{ fontSize: 10, fontFamily: "var(--font-mono)" }}>string</span>,
  },
};

const CustomControl = () => {
  const field = useField();
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-labelledby={field?.labelId}
      aria-describedby={field?.describedBy}
      aria-valuemin={0}
      aria-valuemax={10}
      aria-valuenow={4}
      style={{ height: 8, width: "100%", background: "var(--color-surface-3)", borderRadius: 4 }}
    />
  );
};

/** Controls that are not a single native element read the ids from `useField()`. */
export const CustomControlWithHook: Story = {
  args: {
    label: "Workers",
    description: "How many workers stay warm.",
    children: <CustomControl />,
  },
  play: async ({ canvasElement }) => {
    const slider = within(canvasElement).getByRole("slider", { name: "Workers" });
    await expect(slider).toHaveAccessibleDescription("How many workers stay warm.");
  },
};

/** Long labels end in an ellipsis; long messages wrap. */
export const LongContent: Story = {
  args: {
    layout: "inline",
    label: "A very long field label that does not fit the label column",
    description: undefined,
    error:
      "averyverylongunbrokenidentifier_without_any_spaces_0123456789 is not a valid value for this field",
  },
};

const FormikDemo = () => {
  const formik = useFormik({
    initialValues: { name: "", contact: { email: "" } },
    validate: (v) => {
      const errors: Record<string, unknown> = {};
      if (!v.name) errors.name = "Name is required.";
      if (!/^\S+@\S+$/.test(v.contact.email)) errors.contact = { email: "Enter a valid email." };
      return errors;
    },
    onSubmit: () => {},
  });
  const name = formikField(formik, "name");
  const email = formikField(formik, "contact.email");
  return (
    <form onSubmit={formik.handleSubmit} style={{ display: "grid", gap: 12 }} noValidate>
      <Field label="Name" required error={name.error}>
        <input {...name.control} />
      </Field>
      <Field label="Email" error={email.error} description="Used for notifications.">
        <input type="email" {...email.control} />
      </Field>
      <button type="submit">Save</button>
    </form>
  );
};

/** `formikField(formik, name)` wires values, change/blur handlers and touched-aware errors. */
export const WithFormik: Story = {
  render: () => <FormikDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const name = canvas.getByRole("textbox", { name: /Name/ });
    // No errors before the field is touched or the form submitted.
    await expect(name).not.toBeInvalid();
    await userEvent.click(canvas.getByRole("button", { name: "Save" }));
    await expect(await canvas.findByText("Name is required.")).toBeVisible();
    await expect(name).toBeInvalid();
    await userEvent.type(name, "Ada");
    await userEvent.type(canvas.getByRole("textbox", { name: "Email" }), "ada@example.com");
    await expect(canvas.queryByText("Name is required.")).toBeNull();
    await expect(canvas.queryByText("Enter a valid email.")).toBeNull();
  },
};

/** The react-hook-form adapter, checked against a stand-in form object. */
export const ReactHookFormAdapter: Story = {
  play: async () => {
    const calls: unknown[] = [];
    const form = {
      register: (name: string, rules?: Record<string, unknown>) => {
        calls.push([name, rules]);
        return { name, onChange: () => {}, onBlur: () => {}, ref: () => {} };
      },
      formState: { errors: { contact: { email: { message: "Enter a valid email." } } } },
    };
    const email = rhfField(form, "contact.email", { required: true });
    await expect(email.error).toBe("Enter a valid email.");
    await expect(email.control.name).toBe("contact.email");
    await expect(calls).toEqual([["contact.email", { required: true }]]);
    await expect(rhfField(form, "name").error).toBeUndefined();
    await expect(getIn({ a: [{ b: 1 }] }, "a.0.b")).toBe(1);
  },
};
