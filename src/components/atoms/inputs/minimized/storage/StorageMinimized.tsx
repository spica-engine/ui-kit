import FluidContainer, {
  TypeFluidContainer,
} from "components/atoms/fluid-container/FluidContainer";
import { FC, useRef } from "react";
import styles from "./StorageMinimized.module.scss";
import Button from "components/atoms/button/Button";
import Icon from "components/atoms/icon/Icon";
import Text from "components/atoms/text/Text";
import useFileDrop from "@custom-hooks/useFileDrop";
import FlexElement from "components/atoms/flex-element/FlexElement";
import { TypeFile } from "utils/interface";
import { cx } from "@utils/cx";

export type TypeStorageMinimized = {
  file?: TypeFile;
  placeholder?: string;
  onUpload?: (file: File) => void;
  onClickShowFileSelect?: () => void;
  onDelete?: () => void;
  /** Accessible name of the hidden file input. */
  inputAriaLabel?: string;
  /** Accessible name of the delete button. */
  deleteButtonAriaLabel?: string;
} & TypeFluidContainer;

const StorageMinimized: FC<TypeStorageMinimized> = ({
  file,
  placeholder = "Click or Drag & Drop",
  onUpload,
  onClickShowFileSelect,
  onDelete,
  inputAriaLabel = "Upload file",
  deleteButtonAriaLabel = "Remove file",
  ...props
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const { rootProps, inputProps, isDragActive } = useFileDrop({
    onFiles: ([dropped]) => onUpload?.(dropped),
  });

  return (
    <FluidContainer
      ref={ref}
      alignment="leftCenter"
      dimensionX="fill"
      mode="fill"
      root={{
        children: (
          <FlexElement
            className={cx(styles.storage, isDragActive && styles.dragActive)}
            alignment="leftCenter"
            dimensionX="fill"
            gap={10}
            {...rootProps}
            onClick={() => onClickShowFileSelect?.()}
          >
            <Icon name="storage" size={14} />
            <Text className={styles.text}>{file ? file.name : placeholder}</Text>
            <input {...inputProps} aria-label={inputAriaLabel} />
          </FlexElement>
        ),
      }}
      suffix={{
        children: file && (
          <Button
            variant="icon"
            children={<Icon name="close" />}
            color="transparent"
            onClick={onDelete}
            aria-label={deleteButtonAriaLabel}
            type="button"
          />
        ),
      }}
      {...props}
      className={cx(props.className, styles.storageMinimized)}
    />
  );
};

export default StorageMinimized;
