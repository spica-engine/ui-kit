import { type ChangeEvent, type DragEvent, useCallback, useRef, useState } from "react";

type UseFileDropOptions = {
  /** Called with the dropped or chosen files (only the first one unless `multiple`). */
  onFiles: (files: File[]) => void;
  multiple?: boolean;
  /** Passed to the hidden <input type="file">, e.g. "image/*". */
  accept?: string;
  disabled?: boolean;
};

/**
 * Drag-and-drop plus a hidden file input, without a third-party dropzone. Spread `rootProps`
 * on the drop target and `inputProps` on an <input>; call `openFileDialog()` to browse.
 */
export function useFileDrop({ onFiles, multiple = false, accept, disabled = false }: UseFileDropOptions) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const depth = useRef(0);
  const [isDragActive, setIsDragActive] = useState(false);

  const emit = useCallback(
    (list: FileList | null) => {
      const files = list ? Array.from(list) : [];
      if (!files.length) return;
      onFiles(multiple ? files : files.slice(0, 1));
    },
    [onFiles, multiple]
  );

  const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes("Files");

  const rootProps = {
    onDragEnter: (event: DragEvent<HTMLElement>) => {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      depth.current += 1;
      setIsDragActive(true);
    },
    onDragOver: (event: DragEvent<HTMLElement>) => {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (event: DragEvent<HTMLElement>) => {
      if (disabled || !hasFiles(event)) return;
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setIsDragActive(false);
    },
    onDrop: (event: DragEvent<HTMLElement>) => {
      if (disabled || !hasFiles(event)) return;
      event.preventDefault();
      depth.current = 0;
      setIsDragActive(false);
      emit(event.dataTransfer.files);
    },
  };

  const inputProps = {
    ref: inputRef,
    type: "file" as const,
    multiple,
    accept,
    disabled,
    tabIndex: -1,
    // Visually hidden rather than display:none, so the input keeps its accessible name.
    style: {
      position: "absolute",
      width: 1,
      height: 1,
      padding: 0,
      margin: -1,
      overflow: "hidden",
      clip: "rect(0, 0, 0, 0)",
      whiteSpace: "nowrap",
      border: 0,
    } as const,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      emit(event.target.files);
      // Allow picking the same file again.
      event.target.value = "";
    },
    onClick: (event: React.MouseEvent<HTMLInputElement>) => event.stopPropagation(),
  };

  const openFileDialog = useCallback(() => {
    if (!disabled) inputRef.current?.click();
  }, [disabled]);

  return { rootProps, inputProps, isDragActive, openFileDialog };
}

export default useFileDrop;
