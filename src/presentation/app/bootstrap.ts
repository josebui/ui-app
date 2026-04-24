import "./styles.css";
import { App } from "@modelcontextprotocol/ext-apps";
import {
  getMermaidDiagramAppearance,
  getMermaidDiagramValidationError,
  isMermaidDiagramPayload,
  normalizeMermaidDiagramPayload,
  type MermaidDiagramPayload,
} from "../../domain/diagram/contract.js";
import {
  getFormPayloadValidationError,
  type FormPayload,
} from "../../domain/form/contract.js";
import {
  buildInitialFormState,
  getFormAppearance,
  getFormFields,
  normalizeFormPayload,
  shouldRerenderForFormField,
  type FormFieldState,
} from "../../domain/form/state.js";
import { hydrateMermaidDiagram, renderMermaidDiagramApp } from "../diagram/view.js";
import { submitFormResponse } from "../form/submit.js";
import { renderFormApp } from "../form/view.js";

const app = new App({
  name: "ui-mcp-widget",
  version: "0.1.0",
});

const rootElement = document.getElementById("app");

if (!rootElement) {
  throw new Error("Missing root element");
}

const root = rootElement;

type ActiveView = "form" | "diagram";

let activeView: ActiveView = "form";
let formPayload = normalizeFormPayload();
let diagramPayload = normalizeMermaidDiagramPayload();
let fieldState: FormFieldState = buildInitialFormState(getFormFields(formPayload));
let statusMessage = "";
let schemaErrorMessage = "";
let submitting = false;
let submitted = false;

function escapeSelector(value: string): string {
  return CSS.escape(value);
}

function render(): void {
  if (activeView === "diagram") {
    const availableDisplayModes = app.getHostContext()?.availableDisplayModes ?? [];

    root.innerHTML = renderMermaidDiagramApp({
      diagramPayload,
      schemaErrorMessage,
      appearance: getMermaidDiagramAppearance(diagramPayload),
      canRequestFullscreen: availableDisplayModes.includes("fullscreen"),
    });

    if (!schemaErrorMessage) {
      hydrateMermaidDiagram(root, diagramPayload, app);
    }

    return;
  }

  root.innerHTML = renderFormApp({
    formPayload,
    fieldState,
    statusMessage,
    schemaErrorMessage,
    submitting,
    submitted,
    appearance: getFormAppearance(formPayload),
  });

  if (!schemaErrorMessage) {
    attachFieldListeners(getFormFields(formPayload));
  }

  const submitButton = document.getElementById("submit-button");
  if (!schemaErrorMessage) {
    submitButton?.addEventListener("click", () => {
      void submitCurrentForm();
    });
  }
}

function attachFieldListeners(fields: ReturnType<typeof getFormFields>): void {
  for (const field of fields) {
    const fieldSelector = escapeSelector(field.id);
    const rerenderOnChange = shouldRerenderForFormField(fields, field.id);

    if (field.type === "select") {
      const select = root.querySelector<HTMLSelectElement>(
        `[data-field-id="${fieldSelector}"][data-field-type="select"]`,
      );
      select?.addEventListener("change", (event) => {
        fieldState[field.id] = (event.target as HTMLSelectElement).value;
        if (rerenderOnChange) {
          render();
        }
      });
      continue;
    }

    if (field.type === "radio") {
      root
        .querySelectorAll<HTMLInputElement>(
          `[data-field-id="${fieldSelector}"][data-field-type="radio"]`,
        )
        .forEach((input) => {
          input.addEventListener("change", (event) => {
            fieldState[field.id] = (event.target as HTMLInputElement).value;
            if (rerenderOnChange) {
              render();
            }
          });
        });
      continue;
    }

    if (field.type === "checkbox-group") {
      root
        .querySelectorAll<HTMLInputElement>(
          `[data-field-id="${fieldSelector}"][data-field-type="checkbox-group"]`,
        )
        .forEach((input) => {
          input.addEventListener("change", () => {
            const checkedValues = Array.from(
              root.querySelectorAll<HTMLInputElement>(
                `[data-field-id="${fieldSelector}"][data-field-type="checkbox-group"]:checked`,
              ),
            ).map((checkbox) => checkbox.value);
            fieldState[field.id] = checkedValues;
            if (rerenderOnChange) {
              render();
            }
          });
        });
      continue;
    }

    if (field.type === "textarea") {
      const textarea = root.querySelector<HTMLTextAreaElement>(
        `[data-field-id="${fieldSelector}"][data-field-type="textarea"]`,
      );
      textarea?.addEventListener("input", (event) => {
        fieldState[field.id] = (event.target as HTMLTextAreaElement).value;
      });
      continue;
    }

    if (field.type === "range") {
      const range = root.querySelector<HTMLInputElement>(
        `[data-field-id="${fieldSelector}"][data-field-type="range"]`,
      );
      const badge = root.querySelector<HTMLElement>(`#range-value-${escapeSelector(field.id)}`);
      range?.addEventListener("input", (event) => {
        const nextValue = Number((event.target as HTMLInputElement).value);
        fieldState[field.id] = nextValue;
        if (rerenderOnChange) {
          render();
          return;
        }

        if (badge) {
          badge.textContent = String(nextValue);
        }
      });
      continue;
    }

    const textInput = root.querySelector<HTMLInputElement>(
      `[data-field-id="${fieldSelector}"][data-field-type="text"]`,
    );
    textInput?.addEventListener("input", (event) => {
      fieldState[field.id] = (event.target as HTMLInputElement).value;
    });
  }
}

async function submitCurrentForm(): Promise<void> {
  submitting = true;
  statusMessage = "Submitting...";
  render();

  try {
    const result = await submitFormResponse(app, formPayload, fieldState);
    submitted = result.submitted;
    statusMessage = result.statusMessage;
  } catch (error) {
    statusMessage = error instanceof Error ? error.message : "Failed to submit the form response.";
  } finally {
    submitting = false;
    render();
  }
}

app.ontoolresult = (result) => {
  const structuredContent = result.structuredContent;

  submitting = false;

  if (isMermaidDiagramPayload(structuredContent)) {
    activeView = "diagram";
    diagramPayload = normalizeMermaidDiagramPayload(structuredContent as MermaidDiagramPayload);
    schemaErrorMessage = getMermaidDiagramValidationError(diagramPayload) ?? "";
    submitted = false;
    statusMessage = schemaErrorMessage
      ? "This diagram payload is invalid and could not be rendered."
      : "";
    render();
    return;
  }

  activeView = "form";
  formPayload = normalizeFormPayload(structuredContent as FormPayload | undefined);
  fieldState = buildInitialFormState(getFormFields(formPayload));
  schemaErrorMessage = getFormPayloadValidationError(formPayload) ?? "";
  submitted = false;
  statusMessage = schemaErrorMessage
    ? "This form schema is invalid and cannot be submitted."
    : "Complete this form and submit.";
  render();
};

render();
app.connect();