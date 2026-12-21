import { FC, ReactNode, useEffect, useId, useRef, useState } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import Progress from "@atoms/progress/Progress";
import { useFileDrop } from "@custom-hooks/useFileDrop";
import {
  describeAccept,
  formatBytes,
  splitForEllipsis,
  TypeFileRejection,
  validateFiles,
} from "./fileRules";
import styles from "./FileDropzone.module.scss";

export type TypeDropzoneFileStatus = "idle" | "uploading" | "done" | "error";

export type TypeDropzoneFile = {
  id: string;
  file: File;
  status?: TypeDropzoneFileStatus;
  /** 0–100 while uploading; leave undefined for an indeterminate bar. */
  progress?: number;
  /** Shown when `status` is "error". */
  error?: string;
};

export type TypeFileDropzone = {
  /** The file list (controlled). Leave undefined to let the dropzone keep it. */
  files?: TypeDropzoneFile[];
  /** Called with the whole new list after files are added or removed. */
  onFilesChange?: (files: TypeDropzoneFile[]) => void;
  /** Called with just the newly accepted files (e.g. to start uploading them). */
  onFilesAdded?: (added: TypeDropzoneFile[]) => void;
  /** Called with the files that were not added and why. */
  onReject?: (rejections: TypeFileRejection[]) => void;
  /** Same format as `<input accept>`: ".pdf", "image/png", "image/*"… */
  accept?: string;
  /** Allow more than one file. A new file replaces the old one when false. Defaults to true. */
  multiple?: boolean;
  /** Largest allowed size in bytes. */
  maxSize?: number;
  /** Most files the list may hold. */
  maxFiles?: number;
  disabled?: boolean;
  /** Main text of the drop area. */
  label?: ReactNode;
  /** Accessible name of the hidden file input. */
  "aria-label"?: string;
  /** Second line of the drop area. Defaults to the allowed types and size. */
  hint?: ReactNode;
  /** Small previews for image files. Defaults to true. */
  showThumbnails?: boolean;
  className?: string;
};

let nextId = 0;
const makeId = () => `file-${Date.now().toString(36)}-${(nextId++).toString(36)}`;

/** Object-URL preview of an image; the URL is revoked when the row goes away. */
const Thumbnail: FC<{ file: File }> = ({ file }) => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);
  return url ? <img src={url} alt="" className={styles.thumbImage} /> : null;
};

const FileName: FC<{ name: string }> = ({ name }) => {
  const [head, tail] = splitForEllipsis(name);
  return (
    <span className={styles.name} title={name}>
      <span className={styles.nameHead}>{head}</span>
      {tail && <span className={styles.nameTail}>{tail}</span>}
    </span>
  );
};

/**
 * A drop area for files plus the list of picked files. Drag files onto it, or click / press
 * Enter or Space to browse. Files are checked against `accept`, `maxSize` and `maxFiles`;
 * rejected ones are listed with the reason. Each file shows its size, upload progress or
 * status and a remove button.
 */
const FileDropzone: FC<TypeFileDropzone> = ({
  files: filesProp,
  onFilesChange,
  onFilesAdded,
  onReject,
  accept,
  multiple = true,
  maxSize,
  maxFiles,
  disabled = false,
  label = "Drag files here or click to browse",
  "aria-label": ariaLabel = "Upload files",
  hint,
  showThumbnails = true,
  className,
}) => {
  const id = useId();
  const hintId = `${id}-hint`;
  const [innerFiles, setInnerFiles] = useState<TypeDropzoneFile[]>([]);
  const files = filesProp ?? innerFiles;
  const filesRef = useRef(files);
  filesRef.current = files;
  const [rejections, setRejections] = useState<TypeFileRejection[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const zoneRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const announce = (message: string) =>
    // A trailing no-break space toggles so a repeated message is still announced.
    setAnnouncement((prev) => (prev === message ? `${message} ` : message));

  const commit = (next: TypeDropzoneFile[]) => {
    if (filesProp === undefined) setInnerFiles(next);
    onFilesChange?.(next);
  };

  const handleFiles = (picked: File[]) => {
    const current = filesRef.current;
    const { accepted, rejected } = validateFiles(picked, {
      accept,
      maxSize,
      maxFiles: multiple ? maxFiles : 1,
      existing: multiple ? current.length : 0,
    });
    const added = accepted.map((file) => ({ id: makeId(), file, status: "idle" as const }));
    if (added.length) {
      commit(multiple ? [...current, ...added] : added);
      onFilesAdded?.(added);
    }
    setRejections(rejected);
    if (rejected.length) onReject?.(rejected);
    const parts = [
      added.length === 1
        ? `Added ${added[0].file.name}.`
        : added.length
          ? `Added ${added.length} files.`
          : "",
      ...rejected.map((r) => `${r.file.name} was not added: ${r.message}.`),
    ];
    announce(parts.filter(Boolean).join(" "));
  };

  const { rootProps, inputProps, isDragActive, openFileDialog } = useFileDrop({
    onFiles: handleFiles,
    multiple,
    accept,
    disabled,
  });

  const remove = (item: TypeDropzoneFile, index: number) => {
    commit(files.filter((f) => f.id !== item.id));
    announce(`Removed ${item.file.name}.`);
    // Keep focus nearby: the next row's remove button, else the previous one, else the drop area.
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("[data-remove]");
      const target = buttons?.[Math.min(index, buttons.length - 1)];
      (target ?? zoneRef.current)?.focus();
    });
  };

  const defaultHint = [
    accept && describeAccept(accept),
    maxSize !== undefined && `up to ${formatBytes(maxSize)}`,
    multiple && maxFiles !== undefined && `max ${maxFiles} ${maxFiles === 1 ? "file" : "files"}`,
  ]
    .filter(Boolean)
    .join(" · ");
  const hintText = hint ?? defaultHint;

  return (
    <div className={cx(styles.dropzone, disabled && styles.disabled, className)}>
      <input {...inputProps} aria-label={ariaLabel} />
      {/* The whole area is a drop target and opens the dialog on click; the button inside is the
          keyboard / screen-reader control (Enter and Space click it natively). */}
      <div
        {...rootProps}
        data-drop-target=""
        data-drag-active={isDragActive || undefined}
        className={cx(styles.zone, isDragActive && styles.dragActive)}
        onClick={openFileDialog}
      >
        <span className={styles.zoneIcon} aria-hidden="true">
          <Icon name="fileMultiple" size={20} />
        </span>
        <button
          ref={zoneRef}
          type="button"
          className={styles.title}
          disabled={disabled}
          aria-describedby={hintText ? hintId : undefined}
        >
          {isDragActive ? "Drop to add files" : label}
        </button>
        {hintText && (
          <span id={hintId} className={styles.hint}>
            {hintText}
          </span>
        )}
      </div>

      {rejections.length > 0 && (
        <ul className={styles.rejections} aria-label="Files not added">
          {rejections.map((r, i) => (
            <li key={`${r.file.name}-${i}`} className={styles.rejection}>
              <Icon name="alertCircle" size={14} className={styles.rejectionIcon} />
              <FileName name={r.file.name} />
              <span className={styles.rejectionMessage}>{r.message}</span>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <ul ref={listRef} className={styles.list} aria-label="Files">
          {files.map((item, index) => {
            const { file, status = "idle", progress, error } = item;
            const isImage = showThumbnails && file.type.startsWith("image/");
            return (
              <li key={item.id} className={cx(styles.item, status === "error" && styles.itemError)}>
                <span className={styles.thumb} aria-hidden="true">
                  {isImage ? <Thumbnail file={file} /> : <Icon name="fileDocument" size={18} />}
                </span>
                <span className={styles.main}>
                  <FileName name={file.name} />
                  <span className={styles.meta}>
                    <span>{formatBytes(file.size)}</span>
                    {status === "uploading" && (
                      <span>
                        {progress !== undefined
                          ? `Uploading ${Math.round(progress)}%`
                          : "Uploading…"}
                      </span>
                    )}
                    {status === "done" && (
                      <span className={styles.done}>
                        <Icon name="check" size={12} /> Uploaded
                      </span>
                    )}
                    {status === "error" && (
                      <span className={styles.errorText}>{error ?? "Upload failed"}</span>
                    )}
                  </span>
                  {status === "uploading" && (
                    <Progress
                      value={progress}
                      label={`Uploading ${file.name}`}
                      size="sm"
                      className={styles.progress}
                    />
                  )}
                </span>
                <button
                  type="button"
                  data-remove=""
                  className={styles.remove}
                  aria-label={`Remove ${file.name}`}
                  disabled={disabled}
                  onClick={() => remove(item, index)}
                >
                  <Icon name="close" size={12} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className={styles.srOnly} aria-live="polite" role="status">
        {announcement}
      </div>
    </div>
  );
};

export default FileDropzone;
