import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerUiAppResource } from "./resources/ui-app-resource.js";
import { registerSubmitFormResponseTool } from "./tools/internal/submit-form-response.js";
import { registerShowFormTool } from "./tools/public/show-form.js";
import { registerShowMermaidDiagramTool } from "./tools/public/show-mermaid-diagram.js";

export function createUiMcpServer(): McpServer {
  const server = new McpServer({
    name: "ui-mcp",
    version: "0.1.0",
  });

  registerShowFormTool(server);
  registerShowMermaidDiagramTool(server);
  registerSubmitFormResponseTool(server);
  registerUiAppResource(server);

  return server;
}