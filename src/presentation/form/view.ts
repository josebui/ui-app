import type { ResolvedSurfaceAppearance } from "../../domain/shared/appearance.js";
import type {
  FormFieldDefinition,
  FormPayload,
} from "../../domain/form/contract.js";
import {
  defaultFormFieldValue,
  getVisibleFormFields,
  type FormFieldState,
} from "../../domain/form/state.js";

type RenderFormOptions = {
  formPayload: FormPayload;
  fieldState: FormFieldState;
  statusMessage: string;
  schemaErrorMessage: string;
  submitting: boolean;
  submitted: boolean;
  appearance: ResolvedSurfaceAppearance;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getThemeName(appearance: ResolvedSurfaceAppearance): string {
  return appearance.theme === "light" ? "signal-light" : "signal-dark";
}

function renderField(
  field: FormFieldDefinition,
  fieldState: FormFieldState,
  interactionLocked: boolean,
): string {
  const value = fieldState[field.id] ?? defaultFormFieldValue(field);
  const disabledAttr = interactionLocked ? "disabled" : "";
  const requiredBadge = field.required
    ? '<span class="badge badge-secondary badge-outline badge-xs font-black uppercase tracking-[0.14em]">Required</span>'
    : "";
  const description = field.description
    ? `<p class="field-help">${escapeHtml(field.description)}</p>`
    : "";

  if (field.type === "select") {
    const selectValue = typeof value === "string" ? value : "";
    const placeholderLabel = field.placeholder ?? "Select an option";

    return `
      <label class="widget-field">
        <div class="field-label-row">
          <strong class="field-label">${escapeHtml(field.label)}</strong>
          ${requiredBadge}
        </div>
        ${description}
        <select class="select select-bordered select-sm w-full bg-base-100" data-field-id="${escapeHtml(field.id)}" data-field-type="select" ${disabledAttr}>
          <option value="" ${selectValue.length === 0 ? "selected" : ""} ${field.required ? "disabled" : ""}>${escapeHtml(placeholderLabel)}</option>
          ${(field.options ?? [])
            .map(
              (option) => `
                <option value="${escapeHtml(option.id)}" ${selectValue === option.id ? "selected" : ""}>${escapeHtml(option.label)}</option>
              `,
            )
            .join("")}
        </select>
      </label>
    `;
  }

  if (field.type === "radio") {
    const radioValue = typeof value === "string" ? value : "";

    return `
      <div class="widget-field">
        <div class="field-label-row">
          <strong class="field-label">${escapeHtml(field.label)}</strong>
          ${requiredBadge}
        </div>
        ${description}
        <div class="option-list">
          ${(field.options ?? [])
            .map(
              (option) => `
                <label class="choice-card">
                  <span class="choice-content">
                    <input class="radio radio-primary radio-sm mt-0.5" type="radio" name="${escapeHtml(field.id)}" data-field-id="${escapeHtml(field.id)}" data-field-type="radio" value="${escapeHtml(option.id)}" ${radioValue === option.id ? "checked" : ""} ${disabledAttr} />
                    <span class="grid gap-0.5">
                      <strong class="field-label">${escapeHtml(option.label)}</strong>
                      ${option.description ? `<span class="field-help">${escapeHtml(option.description)}</span>` : ""}
                    </span>
                  </span>
                </label>
              `,
            )
            .join("")}
        </div>
      </div>
    `;
  }

  if (field.type === "checkbox-group") {
    const selectedValues = Array.isArray(value) ? value : [];

    return `
      <div class="widget-field">
        <div class="field-label-row">
          <strong class="field-label">${escapeHtml(field.label)}</strong>
          ${requiredBadge}
        </div>
        ${description}
        <div class="option-list">
          ${(field.options ?? [])
            .map(
              (option) => `
                <label class="choice-card">
                  <span class="choice-content">
                    <input class="checkbox checkbox-primary checkbox-sm mt-0.5" type="checkbox" data-field-id="${escapeHtml(field.id)}" data-field-type="checkbox-group" value="${escapeHtml(option.id)}" ${selectedValues.includes(option.id) ? "checked" : ""} ${disabledAttr} />
                    <span class="grid gap-0.5">
                      <strong class="field-label">${escapeHtml(option.label)}</strong>
                      ${option.description ? `<span class="field-help">${escapeHtml(option.description)}</span>` : ""}
                    </span>
                  </span>
                </label>
              `,
            )
            .join("")}
        </div>
      </div>
    `;
  }

  if (field.type === "textarea") {
    const textValue = typeof value === "string" ? value : "";

    return `
      <label class="widget-field">
        <div class="field-label-row">
          <strong class="field-label">${escapeHtml(field.label)}</strong>
          ${requiredBadge}
        </div>
        ${description}
        <textarea class="textarea textarea-bordered textarea-sm min-h-24 w-full bg-base-100" data-field-id="${escapeHtml(field.id)}" data-field-type="textarea" placeholder="${escapeHtml(field.placeholder ?? "")}" ${disabledAttr}>${escapeHtml(textValue)}</textarea>
      </label>
    `;
  }

  if (field.type === "range") {
    const min = field.min ?? 0;
    const max = field.max ?? 100;
    const step = field.step ?? 1;
    const numericValue = typeof value === "number" ? value : min;

    return `
      <div class="widget-field">
        <div class="field-label-row">
          <strong class="field-label">${escapeHtml(field.label)}</strong>
          ${requiredBadge}
        </div>
        ${description}
        <div class="range-shell">
          <div class="range-meta">
            <span class="badge badge-outline badge-xs">${escapeHtml(String(min))}</span>
            <span id="range-value-${escapeHtml(field.id)}" class="badge badge-primary badge-sm font-black">${escapeHtml(String(numericValue))}</span>
            <span class="badge badge-outline badge-xs">${escapeHtml(String(max))}</span>
          </div>
          <input class="range range-primary range-xs" type="range" data-field-id="${escapeHtml(field.id)}" data-field-type="range" min="${escapeHtml(String(min))}" max="${escapeHtml(String(max))}" step="${escapeHtml(String(step))}" value="${escapeHtml(String(numericValue))}" ${disabledAttr} />
        </div>
      </div>
    `;
  }

  const textValue = typeof value === "string" ? value : "";

  return `
    <label class="widget-field">
      <div class="field-label-row">
        <strong class="field-label">${escapeHtml(field.label)}</strong>
        ${requiredBadge}
      </div>
      ${description}
      <input class="input input-bordered input-sm w-full bg-base-100" type="text" data-field-id="${escapeHtml(field.id)}" data-field-type="text" value="${escapeHtml(textValue)}" placeholder="${escapeHtml(field.placeholder ?? "")}" ${disabledAttr} />
    </label>
  `;
}

export function renderFormApp(options: RenderFormOptions): string {
  const {
    formPayload,
    fieldState,
    statusMessage,
    schemaErrorMessage,
    submitting,
    submitted,
    appearance,
  } = options;
  const fields = getVisibleFormFields(formPayload.fields ?? [], fieldState);
  const hasFields = fields.length > 0;
  const hasSchemaError = schemaErrorMessage.trim().length > 0;
  const themeName = getThemeName(appearance);
  const submitLabel = submitted
    ? "Done"
    : submitting
      ? "Submitting..."
      : formPayload.submitLabel ?? "Submit";

  return `
    <div class="widget-shell" data-theme="${themeName}" data-density="${appearance.density}" data-chrome="${appearance.chrome}" data-submitted="${submitted ? "true" : "false"}">
      <header class="widget-head">
        <h1 class="widget-title">${escapeHtml(formPayload.title ?? "Dynamic Form")}</h1>
        ${
          formPayload.description
            ? `<p class="widget-description">${escapeHtml(formPayload.description)}</p>`
            : ""
        }
      </header>

      <section class="widget-fields">
        ${
          hasSchemaError
            ? `<div class="alert alert-error widget-alert"><span><strong>Invalid form schema.</strong> ${escapeHtml(schemaErrorMessage)}</span></div>`
            : hasFields
              ? fields.map((field) => renderField(field, fieldState, submitting || submitted)).join("")
              : '<div class="alert alert-warning widget-alert"><span><strong>No runtime form schema provided.</strong> The renderer is ready, but this invocation did not include field definitions. Reload VS Code or start a fresh chat after updating MCP tool metadata, then pass a form schema at call time.</span></div>'
        }
      </section>

      <footer class="widget-footer">
        <button id="submit-button" class="btn btn-primary btn-sm min-h-0 h-8 px-4" ${submitting || submitted || !hasFields || hasSchemaError ? "disabled" : ""}>${escapeHtml(submitLabel)}</button>
        <span class="widget-status">${escapeHtml(statusMessage)}</span>
      </footer>
    </div>
  `;
}