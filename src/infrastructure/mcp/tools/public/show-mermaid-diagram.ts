import { renderMermaidASCII, renderMermaidSVG } from "beautiful-mermaid";
import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  getMermaidDiagramValidationError,
  normalizeMermaidDiagramPayload,
} from "../../../../domain/diagram/contract.js";
import { resolveMermaidRenderOptions } from "../../../../domain/diagram/render-options.js";
import {
  APP_RESOURCE_URI,
  SHOW_MERMAID_DIAGRAM_TOOL_NAME,
} from "../../constants.js";
import {
  mermaidColorSchema,
  nonEmptyStringSchema,
  surfaceAppearanceSchema,
} from "../../tool-schemas.js";

export function registerShowMermaidDiagramTool(server: McpServer): void {
  registerAppTool(
    server,
    SHOW_MERMAID_DIAGRAM_TOOL_NAME,
    {
      title: "Show Mermaid Diagram",
      description:
        "Use this when a flow, state machine, sequence, class model, ER model, or chart will be easier to understand visually than through plain text. It renders Mermaid inline through the shared MCP UI app.",
      inputSchema: {
        diagramId: z.string().optional().describe("Stable identifier for the rendered diagram."),
        title: z.string().optional().describe("Short diagram title shown above the render."),
        description: z.string().optional().describe("Optional short caption explaining what the diagram shows."),
        mermaid: nonEmptyStringSchema.describe("Mermaid source text to render."),
        themeName: z
          .string()
          .trim()
          .optional()
          .describe(
            "Optional beautiful-mermaid theme name, such as github-dark, github-light, tokyo-night, or one-dark.",
          ),
        colors: mermaidColorSchema
          .optional()
          .describe(
            "Optional color overrides. bg and fg define the base palette; line, accent, muted, surface, and border refine the look.",
          ),
        appearance: surfaceAppearanceSchema
          .optional()
          .describe(
            "Optional presentation hints for the outer renderer shell. Theme can be dark or light, density can be compact or comfortable, and chrome can be minimal or comfortable.",
          ),
        font: z.string().trim().optional().describe("Optional font family passed through to beautiful-mermaid."),
        transparent: z.boolean().optional().describe("Render the SVG with a transparent background."),
        interactive: z
          .boolean()
          .optional()
          .describe("Enable interactive XY chart hover affordances when the Mermaid source is an xychart."),
        padding: z.number().optional().describe("Optional SVG canvas padding in pixels."),
        nodeSpacing: z.number().optional().describe("Optional horizontal spacing between sibling nodes."),
        layerSpacing: z.number().optional().describe("Optional vertical spacing between layout layers."),
        componentSpacing: z.number().optional().describe("Optional spacing between disconnected components."),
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
    async ({
      diagramId,
      title,
      description,
      mermaid,
      themeName,
      colors,
      appearance,
      font,
      transparent,
      interactive,
      padding,
      nodeSpacing,
      layerSpacing,
      componentSpacing,
    }) => {
      const normalizedMermaid = mermaid.trim();
      const resolved = resolveMermaidRenderOptions({
        themeName,
        colors,
        appearance,
        font,
        transparent,
        interactive,
        padding,
        nodeSpacing,
        layerSpacing,
        componentSpacing,
      });

      const diagram = normalizeMermaidDiagramPayload({
        widgetType: "mermaid-diagram",
        diagramId: diagramId?.trim() || "mermaid-diagram",
        title: title?.trim() || "Mermaid Diagram",
        description: description?.trim() || "Rendered from Mermaid source.",
        mermaid: normalizedMermaid,
        svg: renderMermaidSVG(normalizedMermaid, resolved.renderOptions),
        ascii: renderMermaidASCII(normalizedMermaid, { colorMode: "none" }),
        themeName: resolved.themeName,
        appearance: resolved.appearance,
      });

      const validationError = getMermaidDiagramValidationError(diagram);

      if (validationError) {
        throw new Error(validationError);
      }

      return {
        content: [
          {
            type: "text",
            text: `Rendering Mermaid diagram "${diagram.title}" using the ${resolved.themeName} theme.`,
          },
        ],
        structuredContent: diagram,
      };
    },
  );
}