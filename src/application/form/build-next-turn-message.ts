import {
  formatFormFieldValue,
  isEmptyFormFieldValue,
  type FormFieldValue,
} from "../../domain/form/contract.js";

export function buildNextTurnMessage(
  formId: string,
  title: string | undefined,
  values: Record<string, FormFieldValue>,
  fieldLabels: Record<string, string> | undefined,
): string {
  const labelLines = Object.entries(values)
    .filter(([, value]) => !isEmptyFormFieldValue(value))
    .map(
      ([fieldId, value]) =>
        `- ${fieldLabels?.[fieldId] ?? fieldId}: ${formatFormFieldValue(value)}`,
    );

  return [
    "Continue from this form submission.",
    `Form: ${title?.trim() || formId}`,
    "Submitted values:",
    labelLines.length ? labelLines.join("\n") : "- No values submitted.",
  ].join("\n");
}