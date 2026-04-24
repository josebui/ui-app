import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  registerAppResource,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { APP_RESOURCE_URI } from "../constants.js";

async function readAppHtml(): Promise<string> {
  const candidatePaths = [
    resolve(process.cwd(), "dist/mcp-app.html"),
    fileURLToPath(new URL("../../../../../dist/mcp-app.html", import.meta.url)),
    fileURLToPath(new URL("../../../../dist/mcp-app.html", import.meta.url)),
  ];

  for (const candidatePath of [...new Set(candidatePaths)]) {
    try {
      return await readFile(candidatePath, "utf8");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") {
        continue;
      }

      throw error;
    }
  }

  throw new Error(`UI app bundle not found. Checked: ${candidatePaths.join(", ")}`);
}

export function registerUiAppResource(server: McpServer): void {
  registerAppResource(
    server,
    "UI MCP App",
    APP_RESOURCE_URI,
    {
      mimeType: RESOURCE_MIME_TYPE,
      _meta: {
        ui: {
          prefersBorder: false,
        },
      },
    },
    async () => {
      const html = await readAppHtml();

      return {
        contents: [
          {
            uri: APP_RESOURCE_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
          },
        ],
      };
    },
  );
}