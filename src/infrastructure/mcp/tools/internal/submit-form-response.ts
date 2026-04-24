import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { buildNextTurnMessage } from "../../../../application/form/build-next-turn-message.js";
import {
  formatFormFieldValue,
  type FormFieldValue,
} from "../../../../domain/form/contract.js";
import { SUBMIT_FORM_RESPONSE_TOOL_NAME } from "../../constants.js";
import { submitValueSchema } from "../../tool-schemas.js";

export function registerSubmitFormResponseTool(server: McpServer): void {
  server.registerTool(
    SUBMIT_FORM_RESPONSE_TOOL_NAME,
    {
      title: "Internal Form Submission Handler",
      description:
        "Internal follow-up tool used by the form after the user submits it. This accepts form values and produces the next-turn message. Agents should not call this directly unless replaying a form submission intentionally.",
      inputSchema: {
        widgetId: z.string().describe("Stable identifier of the submitted widget."),
        title: z.string().optional().describe("Optional widget title for the acknowledgement."),
        values: z
          .record(submitValueSchema)
          .describe("Submitted field values keyed by field identifier."),
        fieldLabels: z
          .record(z.string())
          .optional()
          .describe("Optional mapping from field identifier to field label."),
      },
      annotations: {
        readOnlyHint: true,
      },
    },
    async ({ widgetId, title, values, fieldLabels }) => {
      const receivedAt = new Date().toISOString();
      const normalizedTitle = title?.trim() || widgetId;
      const typedValues = values as Record<string, FormFieldValue>;
      const summaryParts = Object.entries(typedValues)
        .filter(([, value]) => {
          if (typeof value === "string") {
            return value.trim().length > 0;
          }

          if (Array.isArray(value)) {
            return value.length > 0;
          }

          return true;
        })
        .map(
          ([fieldId, value]) =>
            `${fieldLabels?.[fieldId] ?? fieldId}: ${formatFormFieldValue(value)}`,
        );

      const summary = summaryParts.length
        ? `Server captured ${summaryParts.join("; ")}.`
        : "Server captured an empty form response.";
      const nextTurnMessage = buildNextTurnMessage(
        widgetId,
        normalizedTitle,
        typedValues,
        fieldLabels,
      );

      return {
        content: [
          {
            type: "text",
            text: `${summary} Timestamp: ${receivedAt}`,
          },
        ],
        structuredContent: {
          widgetId,
          title: normalizedTitle,
          values: typedValues,
          summary,
          receivedAt,
          nextTurnMessage,
        },
      };
    },
  );
}