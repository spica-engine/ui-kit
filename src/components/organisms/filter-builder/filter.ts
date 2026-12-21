/** Pure model helpers for FilterBuilder: operators per type, defaults and readable text. */

export type TypeFilterFieldType = "string" | "number" | "boolean" | "date" | "enum";

export type TypeFilterOption = { label: string; value: string | number };

export type TypeFilterField = {
  key: string;
  label: string;
  type: TypeFilterFieldType;
  /** Choices for `enum` fields. */
  options?: TypeFilterOption[];
};

export type TypeFilterOperator =
  // string
  | "equals"
  | "notEquals"
  | "contains"
  | "startsWith"
  | "isEmpty"
  | "isNotEmpty"
  // number / date
  | "eq"
  | "neq"
  | "lt"
  | "lte"
  | "gt"
  | "gte"
  | "between"
  // boolean
  | "isTrue"
  | "isFalse"
  // enum
  | "is"
  | "isNot"
  | "isAnyOf";

export type TypeFilterCombinator = "and" | "or";

export type TypeFilterRule = {
  id: string;
  field: string;
  operator: TypeFilterOperator;
  /**
   * string/date: string; number: number ("" while empty); between: [from, to];
   * enum is/is not: option value; is any of: option values[]; boolean & empty checks: unused.
   */
  value?: unknown;
};

export type TypeFilterGroup = {
  id: string;
  combinator: TypeFilterCombinator;
  rules: TypeFilterRule[];
};

export type TypeFilterValue = {
  combinator: TypeFilterCombinator;
  rules: (TypeFilterRule | TypeFilterGroup)[];
};

export const OPERATORS: Record<TypeFilterFieldType, TypeFilterOperator[]> = {
  string: ["equals", "notEquals", "contains", "startsWith", "isEmpty", "isNotEmpty"],
  number: ["eq", "neq", "lt", "lte", "gt", "gte", "between"],
  date: ["eq", "neq", "lt", "lte", "gt", "gte", "between"],
  boolean: ["isTrue", "isFalse"],
  enum: ["is", "isNot", "isAnyOf"],
};

export const OPERATOR_LABELS: Record<TypeFilterOperator, string> = {
  equals: "equals",
  notEquals: "not equals",
  contains: "contains",
  startsWith: "starts with",
  isEmpty: "is empty",
  isNotEmpty: "is not empty",
  eq: "=",
  neq: "≠",
  lt: "<",
  lte: "≤",
  gt: ">",
  gte: "≥",
  between: "between",
  isTrue: "is true",
  isFalse: "is false",
  is: "is",
  isNot: "is not",
  isAnyOf: "is any of",
};

export type TypeOperatorArity = "none" | "one" | "two" | "many";

export const operatorsFor = (type: TypeFilterFieldType): TypeFilterOperator[] => OPERATORS[type];

/** How many values an operator takes. */
export const operatorArity = (op: TypeFilterOperator): TypeOperatorArity => {
  switch (op) {
    case "isEmpty":
    case "isNotEmpty":
    case "isTrue":
    case "isFalse":
      return "none";
    case "between":
      return "two";
    case "isAnyOf":
      return "many";
    default:
      return "one";
  }
};

export const defaultValueFor = (op: TypeFilterOperator): unknown => {
  switch (operatorArity(op)) {
    case "none":
      return undefined;
    case "two":
      return ["", ""];
    case "many":
      return [];
    default:
      return "";
  }
};

export const isFilterGroup = (item: TypeFilterRule | TypeFilterGroup): item is TypeFilterGroup =>
  Array.isArray((item as TypeFilterGroup).rules);

const hasValue = (v: unknown) =>
  v !== undefined && v !== null && v !== "" && !(typeof v === "number" && Number.isNaN(v));

/** A rule is complete when its field exists and every value its operator needs is filled. */
export const isRuleComplete = (rule: TypeFilterRule, fields: TypeFilterField[]): boolean => {
  const field = fields.find((f) => f.key === rule.field);
  if (!field || !operatorsFor(field.type).includes(rule.operator)) return false;
  switch (operatorArity(rule.operator)) {
    case "none":
      return true;
    case "two":
      return Array.isArray(rule.value) && hasValue(rule.value[0]) && hasValue(rule.value[1]);
    case "many":
      return Array.isArray(rule.value) && rule.value.length > 0;
    default:
      return hasValue(rule.value);
  }
};

const formatValue = (field: TypeFilterField, v: unknown): string => {
  if (field.type === "enum") {
    const opt = field.options?.find((o) => o.value === v || String(o.value) === String(v));
    return opt ? opt.label : String(v);
  }
  if (field.type === "string") return JSON.stringify(String(v));
  return String(v);
};

/** "Price > 10", "Status is any of Active, Pending"; "" for incomplete rules. */
export const describeRule = (rule: TypeFilterRule, fields: TypeFilterField[]): string => {
  if (!isRuleComplete(rule, fields)) return "";
  const field = fields.find((f) => f.key === rule.field)!;
  const op = OPERATOR_LABELS[rule.operator];
  switch (operatorArity(rule.operator)) {
    case "none":
      return `${field.label} ${op}`;
    case "two": {
      const [a, b] = rule.value as unknown[];
      return `${field.label} between ${formatValue(field, a)} and ${formatValue(field, b)}`;
    }
    case "many":
      return `${field.label} ${op} ${(rule.value as unknown[]).map((v) => formatValue(field, v)).join(", ")}`;
    default:
      return `${field.label} ${op} ${formatValue(field, rule.value)}`;
  }
};

/**
 * Readable text of a filter, e.g. `Price > 10 and Status is Active`. Incomplete rules are left
 * out; groups with more than one rule are wrapped in parentheses. Returns "" when empty.
 */
export const describeFilter = (value: TypeFilterValue, fields: TypeFilterField[]): string => {
  const parts: string[] = [];
  for (const item of value.rules) {
    if (isFilterGroup(item)) {
      const inner = item.rules.map((r) => describeRule(r, fields)).filter(Boolean);
      if (inner.length === 1) parts.push(inner[0]);
      else if (inner.length > 1) parts.push(`(${inner.join(` ${item.combinator} `)})`);
    } else {
      const text = describeRule(item, fields);
      if (text) parts.push(text);
    }
  }
  return parts.join(` ${value.combinator} `);
};

let counter = 0;
/** Default id generator for new rules and groups. */
export const createFilterId = (): string => `f${Date.now().toString(36)}${(counter++).toString(36)}`;

/** A new rule on the first field with its first operator. */
export const createRule = (fields: TypeFilterField[], id: string = createFilterId()): TypeFilterRule => {
  const field = fields[0];
  const operator = field ? operatorsFor(field.type)[0] : "equals";
  return { id, field: field?.key ?? "", operator, value: defaultValueFor(operator) };
};
