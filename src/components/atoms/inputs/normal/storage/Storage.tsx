import { CSSProperties, FC, KeyboardEvent, memo, ReactNode, useId } from "react";
import { cx } from "@utils/cx";
import styles from "./Storage.module.scss";
import FlexElement, { TypeFlexElement } from "@atoms/flex-element/FlexElement";
import Icon from "@atoms/icon/Icon";
import Text, { TypeText } from "@atoms/text/Text";
import { IconName } from "@utils/iconList";
import useFileView from "@custom-hooks/useFileView";
import useFileDrop from "@custom-hooks/useFileDrop";
import { TypeFile } from "@utils/interface";

export type TypeStorageInput = {
  label?: string;
  file?: TypeFile;
  containerProps?: TypeFlexElement;
  dropzoneContainerProps?: {
    uploadIcon?: IconName;
    previewIcon?: IconName;
    description?: ReactNode;
  };
  description?: string;
  errorMessage?: string;
  helperTextProps?: TypeText;
  onUpload?: (file: File) => void;
  onPreview?: () => void;
  onClickShowFileSelect?: () => void;
  /** When set and a file is present, a "Remove file" button is rendered. */
  onDelete?: () => void;
  /** Show the small type badge next to the label (hidden by default). */
  showTypeBadge?: boolean;
};

const StorageInput: FC<TypeStorageInput> = ({
  file,
  label,
  containerProps,
  dropzoneContainerProps,
  description,
  errorMessage,
  helperTextProps,
  onClickShowFileSelect,
  onUpload,
  onPreview,
  onDelete,
  showTypeBadge = false,
}) => {
  const uid = useId();
  const labelId = `${uid}-label`;
  const helperId = `${uid}-helper`;
  const handleActivate = () => {
    if (file?.url) {
      onPreview?.();
    } else {
      onClickShowFileSelect?.();
    }
  };
  const actionLabel = file?.url ? `Preview ${file.name ?? "file"}` : `Replace ${file?.name ?? "file"}`;
  const imgEmbedStyles: CSSProperties = {
    position: "absolute",
    height: "100%",
    width: "100%",
    objectFit: "contain",
  };

  const { rootProps, inputProps, isDragActive } = useFileDrop({
    onFiles: ([dropped]) => onUpload?.(dropped),
  });

  const fileView = useFileView({
    file,
    styles: {
      img: imgEmbedStyles,
      embed: imgEmbedStyles,
    },
  });

  return (
    <FlexElement
      direction="vertical"
      alignment="leftTop"
      dimensionX="fill"
      {...containerProps}
      className={cx(styles.field, containerProps?.className)}
    >
      {label && (
        <div className={styles.fieldHead}>
          <div className={styles.fieldName}>
            <Icon className={styles.icon} name="storage" />
            <span id={labelId}>{label}</span>
          </div>
          {showTypeBadge && <span className={styles.fieldType}>storage</span>}
        </div>
      )}
      <div className={cx(styles.storage, file && styles.hasFile, isDragActive && styles.dragActive)} {...rootProps}>
        <div
          className={styles.storageAction}
          role="button"
          tabIndex={0}
          aria-label={file ? actionLabel : undefined}
          aria-describedby={errorMessage || description ? helperId : undefined}
          onClick={(e) => {
            e.stopPropagation();
            handleActivate();
          }}
          onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              handleActivate();
            }
          }}
        >
          {file ? (
            <>
              {fileView}
              <Icon
                name={dropzoneContainerProps?.previewIcon || "filterCenterFocus"}
                size={32}
                className={styles.previewIcon}
              />
            </>
          ) : (
            <>
              <Icon
                name={dropzoneContainerProps?.uploadIcon || "storage"}
                className={styles.uploadIcon}
              />
              <span>
                {dropzoneContainerProps?.description ??
                  "Upload one image or pick an image from library"}
              </span>
            </>
          )}
        </div>
        <input
          {...inputProps}
          aria-label={label ? undefined : "Upload file"}
          aria-labelledby={label ? labelId : undefined}
        />
      </div>

      {file && onDelete && (
        <button type="button" className={styles.removeButton} onClick={onDelete}>
          <Icon name="close" size="sm" />
          Remove file
        </button>
      )}
      {(errorMessage || description) && (
        <Text
          {...helperTextProps}
          id={helperId}
          size="xsmall"
          variant={errorMessage ? "danger" : "secondary"}
        >
          {errorMessage || description}
        </Text>
      )}
    </FlexElement>
  );
};

export default memo(StorageInput);
