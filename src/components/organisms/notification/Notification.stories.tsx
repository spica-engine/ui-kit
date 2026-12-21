import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import NotificationProvider from "./NotificationProvider";
import useNotification from "./useNotification";
import Button from "../../atoms/button/Button";
import type { NotificationPlacement } from "./types";

const onClose = fn();

const Demo = ({ placement = "topRight" as NotificationPlacement }) => {
  const [api] = useNotification();
  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      <Button onClick={() => api.info({ message: "Info", description: "Something happened.", placement })}>
        Info
      </Button>
      <Button onClick={() => api.success({ message: "Saved", description: "Your changes were saved.", placement, onClose })}>
        Success
      </Button>
      <Button onClick={() => api.error({ message: "Failed", description: "Request failed.", placement })}>
        Error
      </Button>
      <Button onClick={() => api.warning({ message: "Careful", placement })}>Warning</Button>
      <Button onClick={() => api.loading({ message: "Uploading…", key: "upload", placement })}>Loading</Button>
      <Button variant="outlined" onClick={() => api.destroy()}>
        Destroy all
      </Button>
    </div>
  );
};

const meta = {
  title: "Organisms/NotificationProvider",
  component: NotificationProvider,
  args: {
    maxCount: 5,
    duration: 4500,
    top: 24,
    bottom: 24,
    stackGap: 12,
    rtl: false,
    zIndexBase: 1000,
    animationDuration: 300,
    children: null,
  },
  argTypes: {
    maxCount: { control: "number" },
    duration: { control: "number", description: "Default auto-close in ms (per-call `duration: null` = sticky)." },
    top: { control: "number" },
    bottom: { control: "number" },
    stackGap: { control: "number" },
    rtl: { control: "boolean" },
    zIndexBase: { control: "number" },
    animationDuration: { control: "number" },
    children: { control: false },
  },
  render: (args) => (
    <NotificationProvider {...args}>
      <Demo />
    </NotificationProvider>
  ),
  parameters: {
    docs: {
      description: {
        component:
          "Wrap the app in `NotificationProvider`, then call `const [api] = useNotification()` and " +
          "`api.success({ message, description })` (also `info`, `error`, `warning`, `loading`, `open`, `destroy`).",
      },
    },
  },
} satisfies Meta<typeof NotificationProvider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Success" }));
    const toast = await screen.findByRole("group", { name: "success" });
    await expect(within(toast).getByText("Saved")).toBeInTheDocument();
    // Announced once through the provider's single polite live region.
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Success: Saved. Your changes were saved.")
    );
    await expect(screen.getAllByRole("status")).toHaveLength(1);
    await userEvent.click(within(toast).getByRole("button", { name: "Close notification" }));
    await waitFor(() => expect(screen.queryByText("Saved")).toBeNull());
    await expect(onClose).toHaveBeenCalled();
  },
};

/** Errors are announced through the assertive (role="alert") live region. */
export const ErrorUsesAlertRole: Story = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Error" }));
    await expect(await screen.findByText("Failed")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Error: Failed. Request failed.")
    );
  },
};

/** Several toasts still share one live region (no per-toast live regions). */
export const SingleLiveRegion: Story = {
  args: { duration: 0 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Info" }));
    await userEvent.click(canvas.getByRole("button", { name: "Warning" }));
    await waitFor(() => expect(screen.getAllByRole("group")).toHaveLength(2));
    await expect(document.querySelectorAll("[aria-live]")).toHaveLength(2);
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Warning: Careful"));
  },
};

export const AutoClose: Story = {
  args: { duration: 300 },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Info" }));
    await expect(await screen.findByText("Something happened.")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Something happened.")).toBeNull(), { timeout: 3000 });
  },
};

export const MaxCount: Story = {
  args: { maxCount: 2, duration: 0 },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole("button", { name: "Warning" });
    await userEvent.click(button);
    await userEvent.click(button);
    await userEvent.click(button);
    await waitFor(() => expect(screen.getAllByText("Careful")).toHaveLength(2));
  },
};

export const DestroyAll: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Loading" }));
    await expect(await screen.findByText("Uploading…")).toBeInTheDocument();
    await userEvent.click(canvas.getByRole("button", { name: "Destroy all" }));
    await waitFor(() => expect(screen.queryByText("Uploading…")).toBeNull());
  },
};

export const Placements: Story = {
  render: (args) => (
    <NotificationProvider {...args}>
      {(["topLeft", "topRight", "bottomLeft", "bottomRight"] as const).map((p) => (
        <div key={p} style={{ marginBottom: 8 }}>
          <strong>{p}</strong>
          <Demo placement={p} />
        </div>
      ))}
    </NotificationProvider>
  ),
};
