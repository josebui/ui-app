import {
  createDefaultFormPayload,
  isEmptyFormFieldValue,
  type FormFieldDefinition,
  type FormFieldValue,
  type FormFieldVisibilityRule,
  type FormPayload,
} from "./contract.js";
import {
  normalizeSurfaceAppearance,
  type ResolvedSurfaceAppearance,
} from "../shared/appearance.js";

export type FormFieldState = Record<string, FormFieldValue>;

const defaultPayload = createDefaultFormPayload();

export function normalizeFormPayload(payload?: FormPayload): FormPayload {
  return {
    ...defaultPayload,
    ...payload,
    appearance: normalizeSurfaceAppearance(payload?.appearance),
    fields: payload?.fields?.length ? payload.fields : defaultPayload.fields,
  };
}

export function getFormAppearance(payload: FormPayload): ResolvedSurfaceAppearance {
  return normalizeSurfaceAppearance(payload.appearance);
}

export function getFormFields(payload: FormPayload): FormFieldDefinition[] {
  return payload.fields ?? [];
}

export function matchesFormVisibilityRule(
  rule: FormFieldVisibilityRule,
  fieldState: FormFieldState,
): boolean {
  const currentValue = fieldState[rule.fieldId];

  if (rule.equals !== undefined) {
    return currentValue === rule.equals;
  }

  if (rule.includes !== undefined) {
    if (Array.isArray(currentValue)) {
      return currentValue.includes(rule.includes);
    }

    return currentValue === rule.includes;
  }

  return false;
}

export function isFormFieldVisible(
  field: FormFieldDefinition,
  fieldState: FormFieldState,
): boolean {
  if (!field.showWhen?.length) {
    return true;
  }

  return field.showWhen.some((rule) => matchesFormVisibilityRule(rule, fieldState));
}

export function getVisibleFormFields(
  fields: FormFieldDefinition[],
  fieldState: FormFieldState,
): FormFieldDefinition[] {
  return fields.filter((field) => isFormFieldVisible(field, fieldState));
}

export function shouldRerenderForFormField(
  fields: FormFieldDefinition[],
  fieldId: string,
): boolean {
  return fields.some((field) => field.showWhen?.some((rule) => rule.fieldId === fieldId));
}

export function defaultFormFieldValue(field: FormFieldDefinition): FormFieldValue {
  if (field.type === "checkbox-group") {
    return Array.isArray(field.value) ? field.value : [];
  }

  if (field.type === "range") {
    return typeof field.value === "number" ? field.value : field.min ?? 0;
  }

  return typeof field.value === "string" ? field.value : "";
}

export function buildInitialFormState(fields: FormFieldDefinition[]): FormFieldState {
  return Object.fromEntries(fields.map((field) => [field.id, defaultFormFieldValue(field)]));
}

export function validateFormFields(
  fields: FormFieldDefinition[],
  fieldState: FormFieldState,
): string | null {
  for (const field of fields) {
    if (field.required && isEmptyFormFieldValue(fieldState[field.id])) {
      return `${field.label} is required.`;
    }
  }

  return null;
}

export function buildFormSubmissionValues(
  fields: FormFieldDefinition[],
  fieldState: FormFieldState,
): Record<string, FormFieldValue> {
  return Object.fromEntries(fields.map((field) => [field.id, fieldState[field.id]]));
}

export function buildFormFieldLabels(
  fields: FormFieldDefinition[],
): Record<string, string> {
  return Object.fromEntries(fields.map((field) => [field.id, field.label]));
}