import type { ChangeEvent, FocusEvent, ReactNode } from "react";

/**
 * Adapters that turn a form library's state into props for <Field> and its control.
 * They only rely on the libraries' public object shapes, so neither library is a dependency.
 *
 *   const email = formikField(formik, "email");
 *   <Field label="Email" error={email.error} required>
 *     <input type="email" {...email.control} />
 *   </Field>
 */

export type TypeFieldBinding = {
  /** Message for <Field error>, only once the field was touched or the form submitted. */
  error?: ReactNode;
  /** Spread onto the native control (name, value, onChange, onBlur…). */
  control: Record<string, unknown>;
};

/** Reads "a.b.0.c" style paths (Formik and react-hook-form both use them). */
export const getIn = (obj: unknown, path: string): unknown =>
  path
    .split(/[.[\]]/)
    .filter(Boolean)
    .reduce<unknown>((acc, key) => (acc == null ? undefined : (acc as Record<string, unknown>)[key]), obj);

type FormikLike = {
  values: unknown;
  errors: unknown;
  touched: unknown;
  submitCount?: number;
  handleChange: (e: ChangeEvent<unknown>) => void;
  handleBlur: (e: FocusEvent<unknown>) => void;
};

/** Formik: `formikField(useFormik(...), "name")`. */
export const formikField = (formik: FormikLike, name: string): TypeFieldBinding => {
  const message = getIn(formik.errors, name);
  const touched = !!getIn(formik.touched, name) || (formik.submitCount ?? 0) > 0;
  const value = getIn(formik.values, name);
  return {
    error: touched && typeof message === "string" ? message : undefined,
    control: {
      name,
      value: value ?? "",
      onChange: formik.handleChange,
      onBlur: formik.handleBlur,
    },
  };
};

type ReactHookFormLike = {
  register: (name: string, options?: Record<string, unknown>) => Record<string, unknown>;
  formState: { errors: unknown };
};

/** react-hook-form: `rhfField(useForm(), "name", { required: "Required" })`. */
export const rhfField = (
  form: ReactHookFormLike,
  name: string,
  rules?: Record<string, unknown>
): TypeFieldBinding => {
  const fieldError = getIn(form.formState.errors, name) as { message?: string } | undefined;
  return {
    error: fieldError?.message,
    control: form.register(name, rules),
  };
};
