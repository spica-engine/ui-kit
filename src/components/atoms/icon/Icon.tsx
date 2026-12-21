import React, { CSSProperties, memo } from "react";
import styles from "./Icon.module.scss";
import { iconMap, IconName, IconSize, resolveIcon } from "@utils/iconList";
import { cx } from "@utils/cx";

export type TypeIcon = {
  name: IconName;
  className?: string;
  size?: IconSize;
  color?: string;
  style?: CSSProperties;
  role?: string;
} & React.AriaAttributes;

/**
 * Decorative by default (aria-hidden). Pass `aria-label` to expose the icon as an image.
 */
const Icon: React.FC<TypeIcon> = ({ name, className, size = "md", color, style: styleProp, role, ...aria }) => {
  // Both MUI icons and the Spica SVG icons forward aria/role props to the <svg>.
  const IconItem = (resolveIcon(name) ?? iconMap["help"]) as unknown as React.ComponentType<
    Record<string, unknown>
  >;
  const style: CSSProperties | undefined =
    typeof size === "number" || color || styleProp
      ? {
          ...(typeof size === "number" && { width: size, height: size }),
          ...(color && { color }),
          ...styleProp,
        }
      : undefined;
  const labelled = !!aria["aria-label"] || !!aria["aria-labelledby"];
  return (
    <IconItem
      aria-hidden={labelled ? undefined : true}
      role={role ?? (labelled ? "img" : undefined)}
      focusable="false"
      {...aria}
      className={cx(styles.icon, typeof size !== "number" && styles[size], className)}
      style={style}
    />
  );
};

export default memo(Icon);
