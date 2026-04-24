import {
  normalizeSurfaceAppearance,
  type SurfaceAppearance,
} from "../shared/appearance.js";

export type FormFieldType =
  | "select"
  | "radio"
  | "checkbox-group"
  | "textarea"
  | "text"
  | "range";

export type FormFieldValue = string | number | string[];

export type FormOption = {
  id: string;
  label: string;
  description?: string;
};

export type FormFieldVisibilityRule = {
  fieldId: string;
  equals?: string | number;
  includes?: string;
};

export type FormFieldDefinition = {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  placeholder?: string;
  required?: boolean;
  options?: FormOption[];
  min?: number;
  max?: number;
  step?: number;
  value?: FormFieldValue;
  showWhen?: FormFieldVisibilityRule[];
};

export type FormPayload = {
  widgetType?: "dynamic-form";
  widgetId?: string;
  title?: string;
  description?: string;
  submitLabel?: string;
  appearance?: SurfaceAppearance;
  fields?: FormFieldDefinition[];
};

export type FormSubmissionPayload = {
  widgetId?: string;
  title?: string;
  values?: Record<string, FormFieldValue>;
  summary?: string;
  receivedAt?: string;
  nextTurnMessage?: string;
};

const defaultAppearance = normalizeSurfaceAppearance();

const choiceFieldTypes = new Set<FormFieldType>([
  "select",
  "radio",
  "checkbox-group",
]);

function hasNonEmptyText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isChoiceFieldType(type: FormFieldType): boolean {
  return choiceFieldTypes.has(type);
}

function isStringArrayValue(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

export function getFormFieldDefinitionError(
  field: FormFieldDefinition,
): string | null {
  const fieldId = hasNonEmptyText(field.id) ? field.id.trim() : "";

  if (!fieldId) {
    return "Form fields require a non-empty id.";
  }

  if (!hasNonEmptyText(field.label)) {
    return `Field "${fieldId}" requires a non-empty label.`;
  }

  const options = Array.isArray(field.options) ? field.options : undefined;
  const optionIds = new Set<string>();

  if (isChoiceFieldType(field.type)) {
    if (!options?.length) {
      return `Field "${fieldId}" requires at least one option.`;
    }

    for (const option of options) {
      const optionId = hasNonEmptyText(option?.id) ? option.id.trim() : "";
      const optionLabel = hasNonEmptyText(option?.label) ? option.label.trim() : "";

      if (!optionId || !optionLabel) {
        return `Field "${fieldId}" has an option with an empty id or label.`;
      }

      if (optionIds.has(optionId)) {
        return `Field "${fieldId}" has duplicate option ids.`;
      }

      optionIds.add(optionId);
    }
  } else if (options?.length) {
    return `Field "${fieldId}" does not support options.`;
  }

  for (const rule of field.showWhen ?? []) {
    const targetFieldId = hasNonEmptyText(rule.fieldId) ? rule.fieldId.trim() : "";
    const hasEquals = rule.equals !== undefined;
    const hasIncludes = rule.includes !== undefined;

    if (!targetFieldId) {
      return `Field "${fieldId}" has a visibility rule without a target field id.`;
    }

    if (hasEquals === hasIncludes) {
      return `Field "${fieldId}" has an invalid visibility rule.`;
    }
  }

  switch (field.type) {
    case "select":
    case "radio": {
      if (field.value !== undefined && typeof field.value !== "string") {
        return `Field "${fieldId}" must use a string default value.`;
      }

      if (typeof field.value === "string" && !optionIds.has(field.value)) {
        return `Field "${fieldId}" has a default value that is not present in its options.`;
      }

      return null;
    }

    case "checkbox-group": {
      if (field.value !== undefined && !isStringArrayValue(field.value)) {
        return `Field "${fieldId}" must use an array of string values.`;
      }

      if (Array.isArray(field.value) && field.value.some((value) => !optionIds.has(value))) {
        return `Field "${fieldId}" has default values that are not present in its options.`;
      }

      return null;
    }

    case "textarea":
    case "text": {
      if (field.value !== undefined && typeof field.value !== "string") {
        return `Field "${fieldId}" must use a string default value.`;
      }

      return null;
    }

    case "range": {
      if (field.value !== undefined && typeof field.value !== "number") {
        return `Field "${fieldId}" must use a numeric default value.`;
      }

      if (field.step !== undefined && field.step <= 0) {
        return `Field "${fieldId}" must use a positive step.`;
      }

      if (
        field.min !== undefined &&
        field.max !== undefined &&
        field.min > field.max
      ) {
        return `Field "${fieldId}" has min greater than max.`;
      }

      if (typeof field.value === "number") {
        const min = field.min ?? field.value;
        const max = field.max ?? field.value;

        if (field.value < min || field.value > max) {
          return `Field "${fieldId}" has a default value outside its range.`;
        }
      }

      return null;
    }
  }
}

export function getFormPayloadValidationError(
  payload: FormPayload,
): string | null {
  const fields = Array.isArray(payload.fields) ? payload.fields : [];
  const fieldIds = new Set<string>();

  for (const field of fields) {
    const validationError = getFormFieldDefinitionError(field);

    if (validationError) {
      return validationError;
    }

    const fieldId = field.id.trim();

    if (fieldIds.has(fieldId)) {
      return `Duplicate field id "${fieldId}".`;
    }

    fieldIds.add(fieldId);
  }

  for (const field of fields) {
    for (const rule of field.showWhen ?? []) {
      const targetFieldId = rule.fieldId.trim();

      if (!fieldIds.has(targetFieldId)) {
        return `Field "${field.id}" references unknown field "${targetFieldId}" in showWhen.`;
      }
    }
  }

  return null;
}

export function createDefaultFormPayload(): FormPayload {
  return {
    widgetType: "dynamic-form",
    widgetId: "runtime-schema-required",
    title: "Runtime Form Schema Required",
    description:
      "Pass a form schema at tool call time. This fallback only exists so no-argument sessions fail gracefully instead of rendering a hardcoded form.",
    submitLabel: "Awaiting runtime schema",
    appearance: { ...defaultAppearance },
    fields: [],
  };
}

export function formatFormFieldValue(value: FormFieldValue): string {
  if (Array.isArray(value)) {
    return value.join(", ");
  }

  return String(value);
}

export function isEmptyFormFieldValue(value: FormFieldValue | undefined): boolean {
  if (value === undefined) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.length === 0;
  }

  if (typeof value === "number") {
    return false;
  }

  return value.trim().length === 0;
}