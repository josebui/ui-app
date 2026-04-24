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

type TextContentBlock = {
  type: "text";
  text: string;
};

type HostConversationCapability = {
  text?: Record<string, never>;
  image?: Record<string, never>;
  audio?: Record<string, never>;
  resource?: Record<string, never>;
  resourceLink?: Record<string, never>;
  structuredContent?: Record<string, never>;
};

type HostDeliveryCapabilities = {
  updateModelContext?: HostConversationCapability;
  message?: HostConversationCapability;
};

const handoffFailureMessage =
  "Submitted. The next step did not start automatically, so continue from chat instead of resubmitting.";

export type FormSubmissionClient = {
  callServerTool(params: {
    name: string;
    arguments: Record<string, unknown>;
  }): Promise<{
    isError?: boolean;
    content?: unknown;
    structuredContent?: unknown;
  }>;
  getHostCapabilities?: () => HostDeliveryCapabilities | undefined;
  updateModelContext?: (params: {
    content?: TextContentBlock[];
    structuredContent?: Record<string, unknown>;
  }) => Promise<Record<string, unknown>>;
  sendMessage(params: {
    role: "user";
    content: TextContentBlock[];
  }): Promise<{
    isError?: boolean;
  }>;
  requestTeardown?: (params?: Record<string, never>) => Promise<void>;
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

function buildNextTurnContent(nextTurnMessage: string): TextContentBlock[] {
  return [{ type: "text", text: nextTurnMessage }];
}

async function tryUpdateModelContext(
  client: FormSubmissionClient,
  formPayload: FormPayload,
  values: Record<string, unknown>,
  fieldLabels: Record<string, string>,
  nextTurnMessage: string,
): Promise<boolean> {
  const hostCapabilities = client.getHostCapabilities?.();

  if (!hostCapabilities?.updateModelContext || !client.updateModelContext) {
    return false;
  }

  const updateResult = await client.updateModelContext({
    content: buildNextTurnContent(nextTurnMessage),
    structuredContent: {
      widgetId: formPayload.widgetId ?? "dynamic-form",
      title: formPayload.title,
      values,
      fieldLabels,
      nextTurnMessage,
    },
  });

  if (updateResult.isError === true) {
    return false;
  }

  try {
    await client.requestTeardown?.({});
  } catch {
    // Teardown is best effort. A host may ignore or reject it without invalidating the submission.
  }

  return true;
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

  try {
    const contextUpdated = await tryUpdateModelContext(
      client,
      formPayload,
      values,
      fieldLabels,
      nextTurnMessage,
    );

    if (contextUpdated) {
      return {
        kind: "success",
        statusMessage: "Submitted. Context updated for the next turn.",
        submitted: true,
      };
    }
  } catch {
    // Fall back to sending a user message when silent context updates fail.
  }

  let messageResult;

  try {
    messageResult = await client.sendMessage({
      role: "user",
      content: buildNextTurnContent(nextTurnMessage),
    });
  } catch {
    return {
      kind: "message-error",
      statusMessage: handoffFailureMessage,
      submitted: true,
    };
  }

  if (messageResult.isError) {
    return {
      kind: "message-error",
      statusMessage: handoffFailureMessage,
      submitted: true,
    };
  }

  return {
    kind: "success",
    statusMessage: "Submitted. Starting the next step.",
    submitted: true,
  };
}