import { buildNextTurnMessage } from "../../application/form/build-next-turn-message.js";
import type {
  FormPayload,
  FormSubmissionPayload,
} from "../../domain/form/contract.js";
import {
  buildFormFieldLabels,
  buildFormSubmissionValues,
  getFormFields,
  getVisibleFormFields,
  type FormFieldState,
  validateFormFields,
} from "../../domain/form/state.js";
import { SUBMIT_FORM_RESPONSE_TOOL_NAME } from "../../infrastructure/mcp/constants.js";

type ToolResultContent = {
  text?: unknown;
};

export type FormSubmissionClient = {
  callServerTool(params: {
    name: string;
    arguments: Record<string, unknown>;
  }): Promise<{
    isError?: boolean;
    content?: unknown;
    structuredContent?: unknown;
  }>;
  sendMessage(params: {
    role: "user";
    content: Array<{
      type: "text";
      text: string;
    }>;
  }): Promise<{
    isError?: boolean;
  }>;
};

export type FormSubmissionResult =
  | {
      kind: "validation-error" | "tool-error";
      statusMessage: string;
      submitted: false;
    }
  | {
      kind: "message-error" | "success";
      statusMessage: string;
      submitted: true;
    };

export function getToolErrorMessage(result: { content?: unknown }): string {
  if (!Array.isArray(result.content)) {
    return "Failed to submit the form response.";
  }

  for (const item of result.content as ToolResultContent[]) {
    if (typeof item?.text === "string" && item.text.trim().length > 0) {
      return item.text.trim();
    }
  }

  return "Failed to submit the form response.";
}

export async function submitFormResponse(
  client: FormSubmissionClient,
  formPayload: FormPayload,
  fieldState: FormFieldState,
): Promise<FormSubmissionResult> {
  const visibleFields = getVisibleFormFields(getFormFields(formPayload), fieldState);
  const validationError = validateFormFields(visibleFields, fieldState);

  if (validationError) {
    return {
      kind: "validation-error",
      statusMessage: validationError,
      submitted: false,
    };
  }

  const values = buildFormSubmissionValues(visibleFields, fieldState);
  const fieldLabels = buildFormFieldLabels(visibleFields);

  let result;

  try {
    result = await client.callServerTool({
      name: SUBMIT_FORM_RESPONSE_TOOL_NAME,
      arguments: {
        widgetId: formPayload.widgetId ?? "dynamic-form",
        title: formPayload.title,
        values,
        fieldLabels,
      },
    });
  } catch (error) {
    return {
      kind: "tool-error",
      statusMessage:
        error instanceof Error ? error.message : "Failed to submit the form response.",
      submitted: false,
    };
  }

  if (result.isError) {
    return {
      kind: "tool-error",
      statusMessage: getToolErrorMessage(result),
      submitted: false,
    };
  }

  const structured = (result.structuredContent ?? {}) as FormSubmissionPayload;
  const nextTurnMessage = structured.nextTurnMessage?.trim().length
    ? structured.nextTurnMessage
    : buildNextTurnMessage(
        formPayload.widgetId ?? "dynamic-form",
        formPayload.title,
        values,
        fieldLabels,
      );

  let messageResult;

  try {
    messageResult = await client.sendMessage({
      role: "user",
      content: [{ type: "text", text: nextTurnMessage }],
    });
  } catch {
    return {
      kind: "message-error",
      statusMessage:
        "Submitted. The next step did not start automatically, so continue from chat instead of resubmitting.",
      submitted: true,
    };
  }

  if (messageResult.isError) {
    return {
      kind: "message-error",
      statusMessage:
        "Submitted. The next step did not start automatically, so continue from chat instead of resubmitting.",
      submitted: true,
    };
  }

  return {
    kind: "success",
    statusMessage: "Submitted. Starting the next step.",
    submitted: true,
  };
}