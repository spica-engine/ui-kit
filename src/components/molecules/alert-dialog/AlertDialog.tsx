import { FC, ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import Modal from "@atoms/modal/Modal";
import Button from "@atoms/button/Button";
import Icon from "@atoms/icon/Icon";
import { cx } from "@utils/cx";
import styles from "./AlertDialog.module.scss";

export type TypeAlertDialog = {
  open: boolean;
  /** Called with `false` when the user cancels (Cancel, Escape) or after a successful confirm. */
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Extra content between the description and the buttons (e.g. the affected items). */
  children?: ReactNode;
  /** `danger` styles the confirm button red and puts initial focus on Cancel. */
  tone?: "default" | "danger";
  confirmLabel?: string;
  cancelLabel?: string;
  /**
   * When set, the user must type this exact text before Confirm is enabled
   * (for destructive actions such as deleting a project).
   */
  confirmText?: string;
  /**
   * Runs on confirm. If it returns a promise the dialog shows a spinner and stays open until it
   * settles; a rejection keeps the dialog open and shows the error's message.
   */
  onConfirm: () => void | Promise<unknown>;
  className?: string;
};

const messageOf = (error: unknown) =>
  error instanceof Error
    ? error.message
    : typeof error === "string"
      ? error
      : (error as { data?: { message?: string } })?.data?.message ?? "Something went wrong.";

/** A confirmation dialog that interrupts the user (role="alertdialog"). */
const AlertDialog: FC<TypeAlertDialog> = ({
  open,
  onOpenChange,
  title,
  description,
  children,
  tone = "default",
  confirmLabel = tone === "danger" ? "Delete" : "Confirm",
  cancelLabel = "Cancel",
  confirmText,
  onConfirm,
  className,
}) => {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Fresh state every time the dialog opens.
  useEffect(() => {
    if (open) {
      setTyped("");
      setError(null);
      setBusy(false);
    }
  }, [open]);

  const blocked = !!confirmText && typed !== confirmText;

  const cancel = useCallback(() => {
    if (!busy) onOpenChange(false);
  }, [busy, onOpenChange]);

  const confirm = async () => {
    if (blocked || busy) return;
    setError(null);
    try {
      const result = onConfirm();
      if (result && typeof (result as Promise<unknown>).then === "function") {
        setBusy(true);
        await result;
      }
      if (mounted.current) {
        setBusy(false);
        onOpenChange(false);
      }
    } catch (e) {
      if (mounted.current) {
        setBusy(false);
        setError(messageOf(e));
      }
    }
  };

  return (
    <Modal
      isOpen={open}
      onClose={cancel}
      disableClose={busy}
      backdropType="static"
      showCloseButton={false}
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      className={cx(styles.dialog, className)}
    >
      <div className={styles.body}>
        <div className={cx(styles.iconWrap, styles[tone])} aria-hidden="true">
          <Icon name={tone === "danger" ? "warning" : "information"} size={18} />
        </div>
        <div className={styles.text}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {description && (
            <div id={descriptionId} className={styles.description}>
              {description}
            </div>
          )}
          {children && <div className={styles.extra}>{children}</div>}
          {confirmText && (
            <label className={styles.typeToConfirm}>
              <span>
                Type <strong className={styles.code}>{confirmText}</strong> to confirm
              </span>
              <input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void confirm();
                  }
                }}
                autoComplete="off"
                spellCheck={false}
                disabled={busy}
                data-autofocus=""
                className={styles.input}
              />
            </label>
          )}
          {error && (
            <div className={styles.error} role="alert">
              <Icon name="alertCircle" size={14} />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>
      <div className={styles.footer}>
        <Button
          type="button"
          variant="outlined"
          color="default"
          onClick={cancel}
          disabled={busy}
          {...(tone === "danger" && !confirmText ? { "data-autofocus": "" } : {})}
        >
          {cancelLabel}
        </Button>
        <Button
          type="button"
          color={tone === "danger" ? "danger" : "primary"}
          onClick={() => void confirm()}
          disabled={blocked}
          loading={busy}
          keepWidth
          {...(tone !== "danger" && !confirmText ? { "data-autofocus": "" } : {})}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};

export default AlertDialog;

type ConfirmOptions = Omit<TypeAlertDialog, "open" | "onOpenChange" | "onConfirm"> & {
  onConfirm?: () => void | Promise<unknown>;
};

/**
 * Imperative confirmation: `const { confirm, dialog } = useConfirm();` render `{dialog}` once,
 * then `if (await confirm({ title: "Delete project?", tone: "danger" })) …`.
 */
export const useConfirm = () => {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [open, setOpen] = useState(false);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const confirmed = useRef(false);

  const confirm = useCallback((opts: ConfirmOptions) => {
    resolver.current?.(false);
    confirmed.current = false;
    setOptions(opts);
    setOpen(true);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const dialog = options ? (
    <AlertDialog
      {...options}
      open={open}
      onConfirm={async () => {
        await options.onConfirm?.();
        confirmed.current = true;
      }}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          resolver.current?.(confirmed.current);
          resolver.current = null;
        }
      }}
    />
  ) : null;

  return { confirm, dialog };
};
