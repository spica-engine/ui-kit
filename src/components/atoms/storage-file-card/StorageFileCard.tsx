import { FC, memo } from "react";
import styles from "./StorageFileCard.module.scss";
import FlexElement, { TypeFlexElement } from "../flex-element/FlexElement";
import useFileView from "@custom-hooks/useFileView";
import { TypeFile } from "@utils/interface";
import Text, { TypeText } from "../text/Text";
import { cx } from "@utils/cx";

export type TypeStorageFileCard = {
  file: TypeFile;
  viewProps?: TypeFlexElement;
  nameProps?: TypeText;
  renderView?: (file: TypeFile) => React.ReactNode;
};

const StorageFileCard: FC<TypeStorageFileCard & TypeFlexElement> = ({
  file,
  viewProps,
  nameProps,
  renderView,
  ...props
}) => {
  const fileView = useFileView({ file });
  const view = renderView ? renderView(file) : fileView;

  return (
    <FlexElement
      direction="vertical"
      gap={10}
      dimensionX={200}
      dimensionY={200}
      {...props}
      className={cx(props.className, styles.container)}
    >
      <FlexElement
        alignment="center"
        dimensionX={"fill"}
        {...viewProps}
        className={cx(viewProps?.className, styles.viewContainer)}
      >
        {view}
      </FlexElement>
      <FlexElement
        dimensionX="fill"
        alignment="center"
        className={cx(nameProps?.className, styles.name)}
      >
        <Text {...nameProps}>{file.name}</Text>
      </FlexElement>
    </FlexElement>
  );
};

export default memo(StorageFileCard);
