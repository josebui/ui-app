import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  createDefaultFormPayload,
  getFormPayloadValidationError,
} from "../../../../domain/form/contract.js";
import { APP_RESOURCE_URI, SHOW_FORM_TOOL_NAME } from "../../constants.js";
import { formFieldSchema, surfaceAppearanceSchema } from "../../tool-schemas.js";

export function registerShowFormTool(server: McpServer): void {
  registerAppTool(
    server,
    SHOW_FORM_TOOL_NAME,
    {
      title: "Show Inline Structured Form",
      description:
        "Use this when you need bounded, structured, machine-readable user input in chat. Prefer it over plain text for choices, approvals, triage, prioritization, short intake forms, or any follow-up where the user should respond through UI controls instead of a free-form message.",
      inputSchema: {
        widgetId: z.string().optional().describe("Stable identifier for the widget instance or UI step."),
        title: z.string().optional().describe("Short action-oriented widget title shown to the user."),
        description: z.string().optional().describe("Short explanation of what the user should decide or fill in."),
        submitLabel: z.string().optional().describe("Label for the submit button, such as Continue, Approve, or Send."),
        appearance: surfaceAppearanceSchema
          .optional()
          .describe(
            "Optional presentation hints for the renderer. Theme can be dark or light, density can be compact or comfortable, and chrome can be minimal or comfortable.",
          ),
        fields: z
          .array(formFieldSchema)
          .optional()
          .superRefine((fields, context) => {
            const validationError = getFormPayloadValidationError({ fields });

            if (validationError) {
              context.addIssue({
                code: z.ZodIssueCode.custom,
                message: validationError,
              });
            }
          })
          .describe(
            "Dynamic field definitions. Supported field types are select, radio, checkbox-group, textarea, text, and range. Use radio and select for mutually exclusive choices, checkbox-group for multiple selections, textarea or text for short written input, and range for bounded scoring. Fields can also use showWhen rules for conditional visibility, such as revealing a notes field when Other is selected.",
          ),
      },
      annotations: {
        readOnlyHint: true,
      },
      _meta: {
        ui: {
          resourceUri: APP_RESOURCE_URI,
        },
      },
    },
    async ({ widgetId, title, description, submitLabel, appearance, fields }) => {
      const defaultForm = createDefaultFormPayload();
      const hasRuntimeFields = Boolean(fields?.length);

      const formPayload = {
        ...defaultForm,
        widgetId: widgetId?.trim() || (hasRuntimeFields ? "runtime-form" : defaultForm.widgetId),
        title: title?.trim() || defaultForm.title,
        description: description?.trim() || defaultForm.description,
        submitLabel: submitLabel?.trim() || defaultForm.submitLabel,
        appearance: {
          ...defaultForm.appearance,
          ...appearance,
        },
        fields: hasRuntimeFields ? fields : defaultForm.fields,
      };

      const validationError = getFormPayloadValidationError(formPayload);

      if (validationError) {
        throw new Error(validationError);
      }

      return {
        content: [
          {
            type: "text",
            text: hasRuntimeFields
              ? `Rendering form "${formPayload.title}" from runtime schema. This turn ends after the form renders; submitting it should start the next turn from structured input.`
              : "No runtime form schema was provided. Rendering a neutral fallback instead.",
          },
        ],
        structuredContent: formPayload,
      };
    },
  );
}