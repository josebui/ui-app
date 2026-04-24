import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createUiMcpServer } from "./src/infrastructure/mcp/server.js";

async function main(): Promise<void> {
  const server = createUiMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("ui-mcp failed to start", error);
  process.exit(1);
});