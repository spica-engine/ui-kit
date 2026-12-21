import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import FilterBuilder, { TypeFilterBuilder } from "./FilterBuilder";
import {
  TypeFilterField,
  TypeFilterValue,
  describeFilter,
  isRuleComplete,
  operatorArity,
  operatorsFor,
} from "./filter";

const fields: TypeFilterField[] = [
  { key: "name", label: "Name", type: "string" },
  { key: "price", label: "Price", type: "number" },
  { key: "inStock", label: "In stock", type: "boolean" },
  { key: "created", label: "Created", type: "date" },
  {
    key: "status",
    label: "Status",
    type: "enum",
    options: [
      { label: "Active", value: "active" },
      { label: "Pending", value: "pending" },
      { label: "Archived", value: "archived" },
    ],
  },
];

const initial: TypeFilterValue = {
  combinator: "and",
  rules: [
    { id: "r1", field: "price", operator: "gt", value: 10 },
    { id: "r2", field: "status", operator: "is", value: "active" },
  ],
};

let seq = 0;
const nextId = () => `new-${++seq}`;

const Controlled = (args: Partial<TypeFilterBuilder>) => {
  const [value, setValue] = useState<TypeFilterValue>(args.value ?? { combinator: "and", rules: [] });
  return (
    <FilterBuilder
      fields={fields}
      {...args}
      value={value}
      createId={nextId}
      onChange={(v) => {
        setValue(v);
        args.onChange?.(v);
      }}
    />
  );
};

const meta = {
  title: "Organisms/FilterBuilder",
  component: FilterBuilder,
  args: { fields, value: initial, onChange: fn(), showSummary: true, label: "Product filter" },
  render: (args) => <Controlled {...args} />,
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 720 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof FilterBuilder>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Price > 10 and Status is Active")).toBeVisible();

    // Toggle and/or.
    await userEvent.click(canvas.getByRole("button", { name: "or" }));
    await expect(canvas.getByRole("button", { name: "or" })).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByText("Price > 10 or Status is Active")).toBeVisible();

    // Add a rule: defaults to the first field (string) with "equals".
    await userEvent.click(canvas.getByRole("button", { name: "Add rule" }));
    await expect(canvas.getByRole("combobox", { name: "Field for rule 3" })).toHaveValue("name");
    await expect(canvas.getByRole("combobox", { name: "Operator for rule 3" })).toHaveValue("equals");
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Operator for rule 3" }), "contains");
    await userEvent.type(canvas.getByRole("textbox", { name: "Value for rule 3" }), "lamp");
    await expect(canvas.getByText('Price > 10 or Status is Active or Name contains "lamp"')).toBeVisible();

    // Changing the field resets operator and value.
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Field for rule 3" }), "inStock");
    await expect(canvas.getByRole("combobox", { name: "Operator for rule 3" })).toHaveValue("isTrue");
    await expect(canvas.queryByRole("textbox", { name: "Value for rule 3" })).not.toBeInTheDocument();

    // Remove rule 1.
    await userEvent.click(canvas.getByRole("button", { name: "Remove rule 1" }));
    await expect(canvas.getByText("Status is Active or In stock is true")).toBeVisible();
    await expect(args.onChange).toHaveBeenCalled();
  },
};

export const OperatorEditors: Story = {
  args: {
    value: {
      combinator: "and",
      rules: [
        { id: "a", field: "price", operator: "between", value: [10, 20] },
        { id: "b", field: "status", operator: "isAnyOf", value: ["active"] },
        { id: "c", field: "created", operator: "gte", value: "2026-01-01" },
        { id: "d", field: "name", operator: "isEmpty" },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("spinbutton", { name: "From value for rule 1" })).toHaveValue(10);
    await expect(canvas.getByRole("spinbutton", { name: "To value for rule 1" })).toHaveValue(20);
    const values = canvas.getByRole("group", { name: "Values for rule 2" });
    await userEvent.click(within(values).getByRole("checkbox", { name: "Pending" }));
    await expect(within(values).getByRole("checkbox", { name: "Pending" })).toBeChecked();
    await expect(
      canvas.getByText("Price between 10 and 20 and Status is any of Active, Pending and Created ≥ 2026-01-01 and Name is empty")
    ).toBeVisible();
    // Switching to an operator with a different value shape resets the value.
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Operator for rule 1" }), "lt");
    await expect(canvas.getByRole("spinbutton", { name: "Value for rule 1" })).toHaveValue(null);
  },
};

export const WithGroups: Story = {
  args: {
    allowGroups: true,
    value: {
      combinator: "and",
      rules: [
        { id: "r1", field: "inStock", operator: "isTrue" },
        {
          id: "g1",
          combinator: "or",
          rules: [
            { id: "g1r1", field: "price", operator: "lt", value: 5 },
            { id: "g1r2", field: "status", operator: "is", value: "pending" },
          ],
        },
      ],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("In stock is true and (Price < 5 or Status is Pending)")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Remove rule 2 in group 1" }));
    await expect(canvas.getByText("In stock is true and Price < 5")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Add rule to group 1" }));
    await expect(canvas.getByRole("combobox", { name: "Field for rule 2 in group 1" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Add group" }));
    await expect(canvas.getByRole("group", { name: "Group 2" })).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Remove group 2" }));
    await expect(canvas.queryByRole("group", { name: "Group 2" })).not.toBeInTheDocument();
  },
};

export const Empty: Story = {
  args: { value: { combinator: "and", rules: [] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/No rules yet/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Add rule" }));
    await expect(canvas.getByRole("combobox", { name: "Field for rule 1" })).toBeVisible();
  },
};

/** Rows wrap inside a narrow container instead of overflowing. */
export const Narrow: Story = {
  decorators: [
    (Story) => (
      <div style={{ width: 320 }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const root = canvasElement.querySelector<HTMLElement>("[role='group'][aria-label='Product filter']")!;
    await expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth + 1);
  },
};

export const Disabled: Story = { args: { disabled: true } };

/** Unit checks of the model helpers. */
export const HelperCases: Story = {
  play: async () => {
    await expect(operatorsFor("boolean")).toEqual(["isTrue", "isFalse"]);
    await expect(operatorsFor("date")).toContain("between");
    await expect(operatorArity("isAnyOf")).toBe("many");
    await expect(operatorArity("isEmpty")).toBe("none");
    await expect(isRuleComplete({ id: "x", field: "price", operator: "gt", value: "" }, fields)).toBe(false);
    await expect(isRuleComplete({ id: "x", field: "price", operator: "between", value: [1, ""] }, fields)).toBe(false);
    await expect(isRuleComplete({ id: "x", field: "name", operator: "isEmpty" }, fields)).toBe(true);
    await expect(isRuleComplete({ id: "x", field: "missing", operator: "equals", value: "a" }, fields)).toBe(false);
    await expect(describeFilter(initial, fields)).toBe("Price > 10 and Status is Active");
    await expect(describeFilter({ combinator: "and", rules: [] }, fields)).toBe("");
    await expect(
      describeFilter(
        {
          combinator: "or",
          rules: [
            { id: "1", field: "name", operator: "startsWith", value: "A" },
            { id: "2", field: "price", operator: "gt", value: "" }, // incomplete: skipped
            {
              id: "g",
              combinator: "and",
              rules: [
                { id: "3", field: "price", operator: "gte", value: 1 },
                { id: "4", field: "status", operator: "isNot", value: "archived" },
              ],
            },
          ],
        },
        fields
      )
    ).toBe('Name starts with "A" or (Price ≥ 1 and Status is not Archived)');
  },
};

/** Dark theme (axe checks contrast here too). */
export const DarkTheme: Story = {
  ...OperatorEditors,
  args: { ...OperatorEditors.args, allowGroups: true },
  globals: { theme: "dark" },
  play: undefined,
};
