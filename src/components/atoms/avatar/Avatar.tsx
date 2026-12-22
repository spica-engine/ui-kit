import {
  Children,
  createContext,
  FC,
  HTMLAttributes,
  isValidElement,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import { StatusDot, TypeBadgeTone } from "@atoms/badge/Badge";
import styles from "./Avatar.module.scss";

export type TypeAvatarSize = "xs" | "sm" | "md" | "lg";
export type TypeAvatarShape = "circle" | "rounded";

export type TypeAvatar = {
  /** Person or entity name: used for the accessible name, the initials and their colour. */
  name?: string;
  /** Image URL. Falls back to initials (then a generic icon) when missing or broken. */
  src?: string;
  /** Accessible name; defaults to `name`. Without either the avatar is decorative. */
  alt?: string;
  size?: TypeAvatarSize;
  shape?: TypeAvatarShape;
  /** Shows a status dot in the corner. */
  status?: TypeBadgeTone;
  /** Accessible text for the status, appended to the name (e.g. "Online"). */
  statusLabel?: string;
} & Omit<HTMLAttributes<HTMLSpanElement>, "children">;

const sizes: Record<TypeAvatarSize, { icon: number; dot: number }> = {
  xs: { icon: 12, dot: 6 },
  sm: { icon: 14, dot: 7 },
  md: { icon: 18, dot: 9 },
  lg: { icon: 22, dot: 11 },
};

/** Up to two letters: first + last word ("Ada Lovelace" → "AL"); emails use the local part. */
export const getInitials = (name: string): string => {
  const local = name.trim().split("@")[0];
  const words = local.split(/[\s._\-]+/).filter(Boolean);
  if (!words.length) return "";
  const first = (w: string) => Array.from(w)[0] ?? "";
  const letters = words.length === 1 ? first(words[0]) : first(words[0]) + first(words[words.length - 1]);
  return letters.toLocaleUpperCase();
};

/** Number of initials colours (see `.c0` … `.c5` in the stylesheet). */
const COLOR_COUNT = 6;

/** Stable colour index for a name (djb2 hash). */
export const getAvatarColorIndex = (name: string): number => {
  let hash = 5381;
  for (let i = 0; i < name.length; i++) hash = ((hash << 5) + hash + name.charCodeAt(i)) | 0;
  return Math.abs(hash) % COLOR_COUNT;
};

const GroupContext = createContext<{ size?: TypeAvatarSize; shape?: TypeAvatarShape } | null>(null);

/** A person's picture, initials, or a generic person icon. */
const Avatar: FC<TypeAvatar> = ({
  name,
  src,
  alt,
  size: sizeProp,
  shape: shapeProp,
  status,
  statusLabel,
  className,
  ...props
}) => {
  const group = useContext(GroupContext);
  const size = sizeProp ?? group?.size ?? "md";
  const shape = shapeProp ?? group?.shape ?? "circle";
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  const initials = name ? getInitials(name) : "";
  const showImage = !!src && !failed;
  const label = [alt ?? name, status && statusLabel].filter(Boolean).join(", ");

  return (
    <span
      {...props}
      role={label ? "img" : undefined}
      aria-label={label || undefined}
      aria-hidden={label ? undefined : true}
      className={cx(styles.avatar, styles[size], styles[shape], className)}
    >
      <span
        className={cx(
          styles.face,
          !showImage && initials && styles.tinted,
          !showImage && initials && styles[`c${getAvatarColorIndex(name ?? "")}`],
          !showImage && !initials && styles.placeholder
        )}
      >
        {showImage ? (
          <img
            src={src}
            alt=""
            className={styles.image}
            onError={() => setFailed(true)}
            draggable={false}
          />
        ) : initials ? (
          <span className={styles.initials}>{initials}</span>
        ) : (
          <Icon name="person" size={sizes[size].icon} />
        )}
      </span>
      {status && <StatusDot tone={status} size={sizes[size].dot} className={styles.status} />}
    </span>
  );
};

export default Avatar;

export type TypeAvatarGroup = {
  /** `Avatar` elements. */
  children: ReactNode;
  /** Show at most this many avatars; the rest collapse into a "+N" bubble. */
  max?: number;
  size?: TypeAvatarSize;
  shape?: TypeAvatarShape;
  /** Accessible text of the "+N" bubble. */
  moreLabel?: (count: number) => string;
} & HTMLAttributes<HTMLDivElement>;

/** Overlapping avatars, e.g. the members of a team. */
export const AvatarGroup: FC<TypeAvatarGroup> = ({
  children,
  max,
  size = "md",
  shape = "circle",
  moreLabel = (count) => `${count} more`,
  className,
  ...props
}) => {
  const items = Children.toArray(children).filter(isValidElement);
  const limit = max !== undefined && max >= 0 && items.length > max ? max : items.length;
  const visible = items.slice(0, limit);
  const rest = items.length - limit;
  return (
    <GroupContext.Provider value={{ size, shape }}>
      <div role="group" {...props} className={cx(styles.group, className)}>
        {visible}
        {rest > 0 && (
          <span
            role="img"
            aria-label={moreLabel(rest)}
            className={cx(styles.avatar, styles[size], styles[shape])}
          >
            <span className={cx(styles.face, styles.more)}>+{rest}</span>
          </span>
        )}
      </div>
    </GroupContext.Provider>
  );
};
