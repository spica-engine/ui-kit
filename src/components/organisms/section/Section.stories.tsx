import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import Section from "./Section";
import Text from "../../atoms/text/Text";
import Button from "../../atoms/button/Button";

const meta = {
  title: "Organisms/Section",
  component: Section,
  subcomponents: { "Section.Header": Section.Header, "Section.Content": Section.Content, "Section.Footer": Section.Footer },
  argTypes: {
    direction: { control: "inline-radio", options: ["vertical", "horizontal", "wrap"] },
    gap: { control: "number" },
    dimensionX: { control: "text" },
    dimensionY: { control: "text" },
  },
  args: {
    dimensionX: 420,
    dimensionY: "hug",
    children: [
      <Section.Header key="h">
        <Text>Section header</Text>
      </Section.Header>,
      <Section.Content key="c">
        <Text>Section content goes here.</Text>
      </Section.Content>,
      <Section.Footer key="f" alignment="rightCenter">
        <Button>Save</Button>
      </Section.Footer>,
    ],
  },
} satisfies Meta<typeof Section>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Section header")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Save" })).toBeVisible();
  },
};

export const ContentOnly: Story = {
  args: {
    children: (
      <Section.Content>
        <Text>Only content, no header or footer.</Text>
      </Section.Content>
    ),
  },
};
