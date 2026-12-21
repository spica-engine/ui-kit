import { FC, ReactNode } from "react";
import { cx } from "@utils/cx";
import Icon from "@atoms/icon/Icon";
import {
  OPERATOR_LABELS,
  TypeFilterCombinator,
  TypeFilterField,
  TypeFilterGroup,
  TypeFilterOperator,
  TypeFilterRule,
  TypeFilterValue,
  createFilterId,
  createRule,
  defaultValueFor,
  describeFilter,
  isFilterGroup,
  operatorArity,
  operatorsFor,
} from "./filter";
import styles from "./FilterBuilder.module.scss";

export type TypeFilterBuilder = {
  fields: TypeFilterField[];
  value: TypeFilterValue;
  onChange: (value: TypeFilterValue) => void;
  /** Allow one level of nested groups ("Add group"). */
  allowGroups?: boolean;
  /** Show the filter as a readable sentence under the rules. */
  showSummary?: boolean;
  /** Accessible name of the builder. */
  label?: string;
  /** Id generator for new rules and groups. */
  createId?: () => string;
  disabled?: boolean;
  className?: string;
};

type RuleEditorProps = {
  rule: TypeFilterRule;
  fields: TypeFilterField[];
  /** "rule 2" or "rule 1 in group 2" — used in accessible names. */
  name: string;
  prefix: ReactNode;
  disabled?: boolean;
  onChange: (rule: TypeFilterRule) => void;
  onRemove: () => void;
};

const NativeSelect: FC<{
  label: string;
  value: string;
  disabled?: boolean;
  className?: string;
  onChange: (value: string) => void;
  children: ReactNode;
}> = ({ label, value, disabled, className, onChange, children }) => (
  <span className={cx(styles.selectWrap, className)}>
    <select
      className={cx(styles.control, styles.select)}
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {children}
    </select>
    <Icon name="chevronDown" size={14} className={styles.chevron} />
  </span>
);

const toInputValue = (v: unknown) => (v === undefined || v === null ? "" : String(v));

const RuleEditor: FC<RuleEditorProps> = ({ rule, fields, name, prefix, disabled, onChange, onRemove }) => {
  const field = fields.find((f) => f.key === rule.field);
  const operators = field ? operatorsFor(field.type) : [];
  const arity = operatorArity(rule.operator);

  const setField = (key: string) => {
    const next = fields.find((f) => f.key === key);
    if (!next) return;
    const operator = operatorsFor(next.type)[0];
    onChange({ ...rule, field: key, operator, value: defaultValueFor(operator) });
  };

  const setOperator = (op: TypeFilterOperator) => {
    const keep = operatorArity(op) === arity;
    onChange({ ...rule, operator: op, value: keep ? rule.value : defaultValueFor(op) });
  };

  const parse = (raw: string): unknown => {
    if (field?.type === "number") return raw === "" ? "" : Number(raw);
    if (field?.type === "enum" && field.options) {
      const opt = field.options.find((o) => String(o.value) === raw);
      return opt ? opt.value : raw;
    }
    return raw;
  };

  const scalarInput = (label: string, value: unknown, set: (v: unknown) => void) => {
    if (field?.type === "enum" && field.options?.length) {
      return (
        <NativeSelect
          label={label}
          value={toInputValue(value)}
          disabled={disabled}
          className={styles.grow}
          onChange={(raw) => set(parse(raw))}
        >
          <option value="">Select…</option>
          {field.options.map((o) => (
            <option key={String(o.value)} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </NativeSelect>
      );
    }
    const type = field?.type === "number" ? "number" : field?.type === "date" ? "date" : "text";
    return (
      <input
        className={cx(styles.control, styles.input)}
        type={type}
        aria-label={label}
        value={toInputValue(value)}
        placeholder={type === "text" ? "Value" : undefined}
        disabled={disabled}
        onChange={(e) => set(parse(e.target.value))}
      />
    );
  };

  let editor: ReactNode = null;
  if (field && arity === "one") {
    editor = scalarInput(`Value for ${name}`, rule.value, (v) => onChange({ ...rule, value: v }));
  } else if (field && arity === "two") {
    const pair = Array.isArray(rule.value) ? rule.value : ["", ""];
    const setAt = (i: number) => (v: unknown) => {
      const next = [...pair];
      next[i] = v;
      onChange({ ...rule, value: next });
    };
    editor = (
      <span className={styles.range}>
        {scalarInput(`From value for ${name}`, pair[0], setAt(0))}
        <span className={styles.and} aria-hidden="true">
          and
        </span>
        {scalarInput(`To value for ${name}`, pair[1], setAt(1))}
      </span>
    );
  } else if (field && arity === "many") {
    const selected = Array.isArray(rule.value) ? rule.value : [];
    const options = field.options ?? [];
    editor = options.length ? (
      <fieldset className={styles.chips} disabled={disabled}>
        <legend className={styles.srOnly}>Values for {name}</legend>
        {options.map((o) => {
          const checked = selected.some((v) => v === o.value);
          return (
            <label key={String(o.value)} className={cx(styles.chip, checked && styles.chipOn)}>
              <input
                type="checkbox"
                className={styles.chipInput}
                checked={checked}
                onChange={() =>
                  onChange({
                    ...rule,
                    value: checked ? selected.filter((v) => v !== o.value) : [...selected, o.value],
                  })
                }
              />
              {checked && <Icon name="check" size={12} />}
              <span className={styles.chipLabel}>{o.label}</span>
            </label>
          );
        })}
      </fieldset>
    ) : (
      <input
        className={cx(styles.control, styles.input)}
        aria-label={`Values for ${name} (comma separated)`}
        placeholder="a, b, c"
        disabled={disabled}
        value={selected.join(", ")}
        onChange={(e) =>
          onChange({
            ...rule,
            value: e.target.value
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean),
          })
        }
      />
    );
  }

  return (
    <div className={styles.row}>
      <span className={styles.prefix}>{prefix}</span>
      <NativeSelect
        label={`Field for ${name}`}
        value={rule.field}
        disabled={disabled}
        className={styles.fieldSelect}
        onChange={setField}
      >
        {!field && <option value={rule.field}>Unknown field</option>}
        {fields.map((f) => (
          <option key={f.key} value={f.key}>
            {f.label}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        label={`Operator for ${name}`}
        value={rule.operator}
        disabled={disabled || !field}
        className={styles.operatorSelect}
        onChange={(v) => setOperator(v as TypeFilterOperator)}
      >
        {!operators.includes(rule.operator) && <option value={rule.operator}>{OPERATOR_LABELS[rule.operator]}</option>}
        {operators.map((op) => (
          <option key={op} value={op}>
            {OPERATOR_LABELS[op]}
          </option>
        ))}
      </NativeSelect>
      {editor && <span className={styles.valueSlot}>{editor}</span>}
      <button
        type="button"
        className={styles.iconButton}
        aria-label={`Remove ${name}`}
        title={`Remove ${name}`}
        disabled={disabled}
        onClick={onRemove}
      >
        <Icon name="close" size={14} />
      </button>
    </div>
  );
};

const Combinator: FC<{
  value: TypeFilterCombinator;
  label: string;
  disabled?: boolean;
  onChange: (v: TypeFilterCombinator) => void;
}> = ({ value, label, disabled, onChange }) => (
  <div className={styles.combinator} role="group" aria-label={label}>
    {(["and", "or"] as const).map((c) => (
      <button
        key={c}
        type="button"
        aria-pressed={value === c}
        title={c}
        disabled={disabled}
        className={cx(styles.combinatorButton, value === c && styles.on)}
        onClick={() => onChange(c)}
      >
        <span className={styles.buttonLabel}>{c}</span>
      </button>
    ))}
  </div>
);

/** A generic query builder: rows of field / operator / value joined by and/or, with optional groups. */
const FilterBuilder: FC<TypeFilterBuilder> = ({
  fields,
  value,
  onChange,
  allowGroups = false,
  showSummary = false,
  label = "Filter",
  createId = createFilterId,
  disabled,
  className,
}) => {
  const items = value.rules;
  const setItems = (rules: TypeFilterValue["rules"]) => onChange({ ...value, rules });
  const replaceAt = (i: number, item: TypeFilterRule | TypeFilterGroup) =>
    setItems(items.map((x, k) => (k === i ? item : x)));
  const removeAt = (i: number) => setItems(items.filter((_, k) => k !== i));

  let ruleNo = 0;
  let groupNo = 0;
  const prefixFor = (index: number, combinator: TypeFilterCombinator) =>
    index === 0 ? "Where" : combinator;

  const summary = showSummary ? describeFilter(value, fields) : "";

  return (
    <div className={cx(styles.builder, className)} role="group" aria-label={label}>
      <div className={styles.header}>
        <span className={styles.headerText}>Combine rules with</span>
        <Combinator
          value={value.combinator}
          label="Combine rules with"
          disabled={disabled}
          onChange={(combinator) => onChange({ ...value, combinator })}
        />
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>No rules yet. Add a rule to start filtering.</p>
      ) : (
        <div className={styles.rows}>
          {items.map((item, i) => {
            if (isFilterGroup(item)) {
              const g = ++groupNo;
              const gName = `group ${g}`;
              const setGroup = (patch: Partial<TypeFilterGroup>) => replaceAt(i, { ...item, ...patch });
              return (
                <div key={item.id} className={styles.groupRow}>
                  <span className={styles.prefix}>{prefixFor(i, value.combinator)}</span>
                  <div className={styles.group} role="group" aria-label={`Group ${g}`}>
                    <div className={styles.groupHeader}>
                      <Combinator
                        value={item.combinator}
                        label={`Combine rules in ${gName} with`}
                        disabled={disabled}
                        onChange={(combinator) => setGroup({ combinator })}
                      />
                      <button
                        type="button"
                        className={cx(styles.iconButton, styles.groupRemove)}
                        aria-label={`Remove ${gName}`}
                        title={`Remove ${gName}`}
                        disabled={disabled}
                        onClick={() => removeAt(i)}
                      >
                        <Icon name="delete" size={14} />
                      </button>
                    </div>
                    {item.rules.length === 0 && <p className={styles.empty}>This group has no rules.</p>}
                    {item.rules.map((rule, k) => (
                      <RuleEditor
                        key={rule.id}
                        rule={rule}
                        fields={fields}
                        name={`rule ${k + 1} in ${gName}`}
                        prefix={prefixFor(k, item.combinator)}
                        disabled={disabled}
                        onChange={(r) => setGroup({ rules: item.rules.map((x, j) => (j === k ? r : x)) })}
                        onRemove={() => setGroup({ rules: item.rules.filter((_, j) => j !== k) })}
                      />
                    ))}
                    <div className={styles.footer}>
                      <button
                        type="button"
                        className={styles.addButton}
                        disabled={disabled || fields.length === 0}
                        title={`Add rule to ${gName}`}
                        onClick={() => setGroup({ rules: [...item.rules, createRule(fields, createId())] })}
                      >
                        <Icon name="plus" size={14} />
                        <span className={styles.buttonLabel}>
                          Add rule<span className={styles.srOnly}> to {gName}</span>
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            }
            const n = ++ruleNo;
            return (
              <RuleEditor
                key={item.id}
                rule={item}
                fields={fields}
                name={`rule ${n}`}
                prefix={prefixFor(i, value.combinator)}
                disabled={disabled}
                onChange={(r) => replaceAt(i, r)}
                onRemove={() => removeAt(i)}
              />
            );
          })}
        </div>
      )}

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.addButton}
          disabled={disabled || fields.length === 0}
          title="Add rule"
          onClick={() => setItems([...items, createRule(fields, createId())])}
        >
          <Icon name="plus" size={14} />
          <span className={styles.buttonLabel}>Add rule</span>
        </button>
        {allowGroups && (
          <button
            type="button"
            className={styles.addButton}
            disabled={disabled || fields.length === 0}
            title="Add group"
            onClick={() =>
              setItems([
                ...items,
                { id: createId(), combinator: value.combinator === "and" ? "or" : "and", rules: [createRule(fields, createId())] },
              ])
            }
          >
            <Icon name="plus" size={14} />
            <span className={styles.buttonLabel}>Add group</span>
          </button>
        )}
      </div>

      {showSummary && (
        <p className={styles.summary}>
          <span className={styles.summaryLabel}>Filter:</span> <span>{summary || "none"}</span>
        </p>
      )}
    </div>
  );
};

export default FilterBuilder;
