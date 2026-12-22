import { FC, ReactNode } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import Badge, { TypeBadgeTone } from "@atoms/badge/Badge";
import useCopyToClipboard from "@custom-hooks/useCopyToClipboard";
import styles from "./EndpointDisplay.module.scss";

const METHOD_TONES: Record<string, TypeBadgeTone> = {
  GET: "success",
  POST: "accent",
  PUT: "warning",
  PATCH: "info",
  DELETE: "danger",
};

export type TypeEndpointDisplay = {
  /** HTTP method; omit for non-HTTP endpoints (e.g. a WebSocket URL). */
  method?: string;
  url: string;
  /** Accessible name prefix, e.g. "Orders API". */
  label?: string;
  /** Extra actions after the copy button (e.g. a "Try it" button). */
  actions?: ReactNode;
  className?: string;
};

/** Method + URL in one line, with a copy button. Long URLs end in an ellipsis (full URL on hover). */
const EndpointDisplay: FC<TypeEndpointDisplay> = ({
  method,
  url,
  label = "Endpoint",
  actions,
  className,
}) => {
  const { copy, copied, failed } = useCopyToClipboard();
  const upper = method?.toUpperCase();

  return (
    <div className={cx(styles.endpoint, className)}>
      {upper && (
        <Badge mono size="sm" tone={METHOD_TONES[upper] ?? "neutral"} className={styles.method}>
          {upper}
        </Badge>
      )}
      <code className={styles.url} title={url}>
        {url}
      </code>
      <button
        type="button"
        className={styles.copy}
        onClick={() => void copy(url)}
        aria-label={`Copy ${label} URL`}
      >
        <Icon name={copied ? "check" : "contentCopy"} size={14} />
      </button>
      {actions}
      <span className={styles.srOnly} role="status" aria-live="polite">
        {copied ? "URL copied" : failed ? "Copy failed" : ""}
      </span>
    </div>
  );
};

export default EndpointDisplay;
