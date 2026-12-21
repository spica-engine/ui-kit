import { FC, ReactNode, useId } from "react";
import Icon from "@atoms/icon/Icon";
import { cx } from "@utils/cx";
import styles from "./Stepper.module.scss";

export type StepStatus = "complete" | "current" | "upcoming" | "error";

export type StepperStep = {
  title: ReactNode;
  description?: ReactNode;
  optional?: boolean;
  /** Overrides the status derived from `activeStep`. */
  status?: StepStatus;
  /** Stable key (defaults to the index). */
  id?: string;
};

export type TypeStepper = {
  steps: StepperStep[];
  /** Zero-based index of the current step. Earlier steps are complete, later ones upcoming. */
  activeStep?: number;
  /**
   * Horizontal steppers collapse to a one-line "Step 2 of 4 · Title" summary when their
   * container is narrow.
   */
  orientation?: "horizontal" | "vertical";
  /** When set, completed (and errored, non-current) steps become buttons that call this. */
  onStepClick?: (index: number, step: StepperStep) => void;
  /** Accessible name of the step list. */
  "aria-label"?: string;
  /** Words used in each step's accessible name, e.g. "Step 2, Shipping, current". */
  statusLabels?: Partial<Record<StepStatus, string>>;
  /** Builds the "Step N" prefix (for translation). */
  formatStepLabel?: (stepNumber: number) => string;
  /** Builds the collapsed summary prefix, e.g. "Step 2 of 4". */
  formatSummary?: (stepNumber: number, total: number) => string;
  optionalLabel?: string;
  className?: string;
};

const defaultStatusLabels: Record<StepStatus, string> = {
  complete: "completed",
  current: "current",
  upcoming: "not started",
  error: "error",
};

export const getStepStatus = (step: StepperStep, index: number, activeStep: number): StepStatus =>
  step.status ?? (index < activeStep ? "complete" : index === activeStep ? "current" : "upcoming");

const titleText = (title: ReactNode) =>
  typeof title === "string" || typeof title === "number" ? String(title) : undefined;

const Stepper: FC<TypeStepper> = ({
  steps,
  activeStep = 0,
  orientation = "horizontal",
  onStepClick,
  "aria-label": ariaLabel = "Progress",
  statusLabels,
  formatStepLabel = (n) => `Step ${n}`,
  formatSummary = (n, total) => `Step ${n} of ${total}`,
  optionalLabel = "Optional",
  className,
}) => {
  const baseId = useId();
  const labels = { ...defaultStatusLabels, ...statusLabels };
  const activeIndex = Math.min(Math.max(activeStep, 0), Math.max(steps.length - 1, 0));
  const active = steps[activeIndex];

  return (
    <nav
      aria-label={ariaLabel}
      className={cx(styles.stepper, styles[orientation], className)}
      data-orientation={orientation}
    >
      <ol className={styles.list}>
        {steps.map((step, index) => {
          const status = getStepStatus(step, index, activeStep);
          const isCurrent = index === activeStep;
          const clickable =
            !!onStepClick && !isCurrent && (status === "complete" || (status === "error" && index < activeStep));
          const id = `${baseId}-${index}`;
          const descId = `${id}-desc`;
          const text = titleText(step.title);

          const indicator = (
            <span className={styles.indicator} aria-hidden="true">
              {status === "complete" ? (
                <Icon name="check" size="sm" />
              ) : status === "error" ? (
                <Icon name="alertCircle" size="sm" />
              ) : (
                index + 1
              )}
            </span>
          );

          const label = (
            <span className={styles.titleRow}>
              <span className={styles.srOnly}>{`${formatStepLabel(index + 1)}, `}</span>
              <span className={styles.title} title={text}>
                {step.title}
              </span>
              <span className={styles.srOnly}>
                {`, ${labels[status]}${step.optional ? `, ${optionalLabel.toLowerCase()}` : ""}`}
              </span>
            </span>
          );

          // Optional tag and description sit outside the button so its name is exactly
          // "Step N, Title, status" (axe label-content-name-mismatch); the description is
          // linked with aria-describedby instead.
          const meta =
            step.optional || step.description ? (
              <span className={styles.meta}>
                {step.optional && (
                  <span className={styles.optional} aria-hidden="true">
                    {optionalLabel}
                  </span>
                )}
                {step.description && (
                  <span id={descId} className={styles.description}>
                    {step.description}
                  </span>
                )}
              </span>
            ) : null;

          return (
            <li
              key={step.id ?? index}
              className={cx(styles.step, styles[status], clickable && styles.clickable)}
              aria-current={isCurrent ? "step" : undefined}
              data-status={status}
            >
              {clickable ? (
                <span className={styles.main}>
                  <button
                    type="button"
                    className={styles.content}
                    // Explicit name for string titles: the visually hidden parts are absolutely
                    // positioned, which makes name-from-content insert stray spaces.
                    aria-label={
                      text !== undefined
                        ? `${formatStepLabel(index + 1)}, ${text}, ${labels[status]}${
                            step.optional ? `, ${optionalLabel.toLowerCase()}` : ""
                          }`
                        : undefined
                    }
                    aria-describedby={step.description ? descId : undefined}
                    onClick={() => onStepClick?.(index, step)}
                  >
                    {indicator}
                    {label}
                  </button>
                  {meta}
                </span>
              ) : (
                <span className={styles.main}>
                  <span className={styles.content}>
                    {indicator}
                    {label}
                  </span>
                  {meta}
                </span>
              )}
              {index < steps.length - 1 && <span className={styles.connector} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      {orientation === "horizontal" && active && (
        // Shown instead of the list in narrow containers (CSS container query); the list is
        // then display:none, so only one of the two is exposed to assistive technology.
        <div className={styles.summary}>
          <p className={styles.summaryText} title={titleText(active.title)}>
            <span className={styles.summaryStep}>{formatSummary(activeIndex + 1, steps.length)}</span>
            <span className={styles.summarySep} aria-hidden="true">
              &nbsp;·&nbsp;
            </span>
            <span className={styles.srOnly}>, </span>
            <span className={styles.summaryTitle}>{active.title}</span>
          </p>
          <span className={styles.bar} aria-hidden="true">
            {steps.map((step, index) => (
              <span
                key={step.id ?? index}
                className={cx(styles.segment, styles[getStepStatus(step, index, activeStep)])}
              />
            ))}
          </span>
        </div>
      )}
    </nav>
  );
};

export default Stepper;
