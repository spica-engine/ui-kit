import { Component, ErrorInfo, FC, ReactNode } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import ScrollArea from "@atoms/scroll-area/ScrollArea";
import styles from "./ErrorBoundary.module.scss";

export type TypeErrorBoundaryFallbackRender = (error: Error, reset: () => void) => ReactNode;

export type TypeErrorBoundary = {
  children?: ReactNode;
  /** Shown instead of the children after an error. A function receives the error and `reset`. */
  fallback?: ReactNode | TypeErrorBoundaryFallbackRender;
  /** Called once per caught error (log it, report it). */
  onError?: (error: Error, info: ErrorInfo) => void;
  /** Called after the boundary resets (Try again or a `resetKeys` change). */
  onReset?: () => void;
  /** The boundary resets when any of these values change. */
  resetKeys?: unknown[];
  /** Heading of the default fallback. */
  title?: ReactNode;
  className?: string;
};

type State = { error: Error | null };

const toError = (value: unknown): Error =>
  value instanceof Error ? value : new Error(typeof value === "string" ? value : String(value));

const keysChanged = (a: unknown[] = [], b: unknown[] = []) =>
  a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]));

export type TypeErrorFallback = {
  error: Error;
  reset?: () => void;
  title?: ReactNode;
  className?: string;
};

/** The default fallback: message, "Try again" and the stack trace in a collapsible section. */
export const ErrorFallback: FC<TypeErrorFallback> = ({
  error,
  reset,
  title = "Something went wrong",
  className,
}) => (
  <div role="alert" className={cx(styles.fallback, className)}>
    <div className={styles.header}>
      <Icon name="alertCircle" size={18} className={styles.icon} />
      <div className={styles.text}>
        <p className={styles.title}>{title}</p>
        {error.message && <p className={styles.message}>{error.message}</p>}
      </div>
    </div>
    {reset && (
      <div className={styles.actions}>
        <button type="button" className={styles.retry} onClick={reset}>
          <Icon name="refresh" size={14} />
          Try again
        </button>
      </div>
    )}
    {error.stack && (
      <details className={styles.details}>
        <summary className={styles.summary}>
          <Icon name="chevronRight" size={14} className={styles.chevron} />
          Details
        </summary>
        <ScrollArea aria-label="Error details" maxHeight={220} className={styles.stackArea}>
          <pre className={styles.stack}>{error.stack}</pre>
        </ScrollArea>
      </details>
    )}
  </div>
);

/** Catches errors thrown while rendering its children and shows a fallback instead. */
class ErrorBoundary extends Component<TypeErrorBoundary, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error: toError(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    this.props.onError?.(toError(error), info);
  }

  componentDidUpdate(prevProps: TypeErrorBoundary, prevState: State) {
    // Only reset for key changes that happen after the error, not the render that caught it.
    if (
      this.state.error &&
      prevState.error === this.state.error &&
      keysChanged(prevProps.resetKeys, this.props.resetKeys)
    ) {
      this.reset();
    }
  }

  reset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    const { error } = this.state;
    const { fallback, children, title, className } = this.props;
    if (!error) return children;
    if (typeof fallback === "function") return fallback(error, this.reset);
    if (fallback !== undefined) return fallback;
    return <ErrorFallback error={error} reset={this.reset} title={title} className={className} />;
  }
}

export default ErrorBoundary;
