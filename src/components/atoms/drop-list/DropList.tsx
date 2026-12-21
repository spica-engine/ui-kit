import { FC, memo, useRef, useState, useEffect } from "react";
import styles from "./DropList.module.scss";
import FlexElement from "../flex-element/FlexElement";
import Button from "../button/Button";
import { cx } from "@utils/cx";

export type TypeDropList = {
  active?: number;
  length?: number;
  maxItems?: number;
  onCreate?: () => void;
  onChange?: (index: number) => void;
  onDelete?: (index: number) => void;
};

const DropListItem: FC<{
  activeIndex: number;
  index: number;
  onDelete: () => void;
  onClick: () => void;
}> = ({ activeIndex, index, onDelete, onClick }) => {
  const [showDeleteButton, setShowDeleteButton] = useState(false);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    hoverTimeoutRef.current && clearTimeout(hoverTimeoutRef.current);
    setShowDeleteButton(true);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setShowDeleteButton(false);
    }, 1000);
  };

  const handleDeleteButtonInteraction = (isEntering: boolean) => {
    if (isEntering) {
      hoverTimeoutRef.current && clearTimeout(hoverTimeoutRef.current);
      setShowDeleteButton(true);
    } else {
      setShowDeleteButton(false);
    }
  };

  useEffect(() => {
    return () => {
      hoverTimeoutRef.current && clearTimeout(hoverTimeoutRef.current);
    };
  }, []);

  return (
    <FlexElement
      alignment="center"
      gap={4}
      direction="vertical"
      className={styles.dropListItemContainer}
      // Keyboard users get the delete button too (it used to appear on hover only).
      onFocus={() => handleDeleteButtonInteraction(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setShowDeleteButton(false);
        }
      }}
    >
      {showDeleteButton && (
        <Button
          color="transparent"
          variant="filled"
          keepWidth={false}
          onClick={onDelete}
          className={styles.deleteButton}
          containerProps={{ className: styles.deleteButtonContent }}
          onMouseEnter={() => handleDeleteButtonInteraction(true)}
          onMouseLeave={() => handleDeleteButtonInteraction(false)}
          aria-label={`Remove item ${index + 1}`}
        >
          -
        </Button>
      )}
      <Button
        color="transparent"
        variant="filled"
        keepWidth={false}
        onClick={onClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={cx(activeIndex === index && styles.active)}
        aria-label={`Item ${index + 1}`}
        aria-pressed={activeIndex === index}
      >
        {index + 1}
      </Button>
    </FlexElement>
  );
};

const DropList: FC<TypeDropList> = ({
  active = 0,
  length = 0,
  maxItems,
  onChange,
  onCreate,
  onDelete,
}) => {
  const handleClickItem = (index: number) => onChange?.(index);
  const isFull = maxItems !== undefined && length >= maxItems;
  const handleClickCreate = () => !isFull && onCreate?.();
  const handleDeleteItem = (index: number) => onDelete?.(index);

  return (
    <FlexElement className={styles.container} dimensionX="fill" alignment="leftCenter">
      {new Array(length).fill(0).map((_, index) => (
        <DropListItem
          key={index}
          activeIndex={active}
          index={index}
          onDelete={() => handleDeleteItem(index)}
          onClick={() => handleClickItem(index)}
        />
      ))}
      <Button
        color="transparent"
        variant="filled"
        onClick={handleClickCreate}
        disabled={isFull}
        containerProps={{ className: styles.addButtonContent }}
        aria-label="Add item"
      >
        +
      </Button>
    </FlexElement>
  );
};

export default memo(DropList);
