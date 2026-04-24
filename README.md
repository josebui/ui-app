# ui-mcp

Local MCP UI server and inline app for VS Code GitHub Copilot.

## Goal

Prove two things in Copilot Chat:

1. A local MCP tool can render a rich inline widget.
2. Using the widget sends a response back to the MCP server and hands off the next-turn context to the host.

## Project shape

- `server.ts` is the stdio entrypoint and delegates MCP registration to `src/infrastructure/mcp/server.ts`.
- `src/infrastructure/mcp/tools/public/*` contains the agent-facing tool definitions.
- `src/infrastructure/mcp/tools/internal/*` contains the internal callback tool used by the inline app runtime.
- `src/domain/*`, `src/application/*`, and `src/presentation/*` separate contracts/state, orchestration, and UI rendering.
- `.vscode/mcp.json` registers the local server with VS Code.

## Tools

- `show_selection_widget`
   Renders a schema-driven widget. This is the primary affordance the agent should use for bounded user input such as choices, approvals, triage, prioritization, and small intake forms.
- `show_mermaid_diagram`
   Renders Mermaid as an inline diagram through the same app surface. Use it when structure, flow, state, relationships, or charts are clearer visually than in prose.
- `submit_widget_response`
   Internal follow-up tool used by the widget to hand submitted values back to the server and produce the next-turn message.

## Agent Trigger Model

- The agent discovers this MCP through the tool metadata exposed by `server.ts`.
- To make the UI path easier to trigger automatically, this repo also includes workspace instructions in `.github/prompts/copilot-instructions.md` telling Copilot when widgets or diagrams should be preferred over plain text.
- The intended behavior is proactive: if the user needs to choose, approve, rank, triage, or fill in a small structured form, the agent should reach for `show_selection_widget` without waiting for an explicit request for UI.
- If the user needs a quick visual explanation of system shape or data flow, the agent should reach for `show_mermaid_diagram` instead of describing the whole thing in paragraphs.
- For clarification or exploratory widgets, the schema should usually include an escape hatch such as `Other`, a short notes field, or both.
- Conditional visibility is supported through `showWhen`, so a notes field can appear only when `Other` is selected.

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Build the server and widget:

   ```bash
   npm run build
   ```

   Run the automated checks:

   ```bash
   npm run typecheck
   npm test
   ```

3. Open this workspace in VS Code.
4. Make sure the `ui-mcp` MCP server is enabled and trusted.
5. Open Copilot Chat in agent mode and call the widget tool with a runtime schema.

## Configure the MCP server

Document the MCP registration explicitly. The repo supports three distinct setups and they should not be mixed:

1. Workspace development in this repo.
2. An installed or linked `ui-mcp` command.
3. A built repo checkout without installing the package globally.

### Development in this workspace

Use [.vscode/mcp.json](.vscode/mcp.json) when you are actively changing the server or UI app in this repository.

```json
{
   "servers": {
      "ui-mcp": {
         "type": "stdio",
         "command": "npm",
         "args": ["run", "serve:mcp:dev", "--silent"],
         "cwd": "${workspaceFolder}",
         "dev": {
            "watch": [
               "server.ts",
               "src/**",
               "mcp-app.html",
               "vite.config.ts",
               "package.json",
               "package-lock.json",
               "tsconfig.json",
               "tsconfig.app.json"
            ]
         }
      }
   }
}
```

Use this only for local development. It depends on `npm`, `tsx`, and the source tree being present.

### Installed or linked command

Use this after `npm link` from this repo or after installing the package into a location on your PATH.

```json
{
   "servers": {
      "ui-mcp": {
         "type": "stdio",
         "command": "ui-mcp"
      }
   }
}
```

This is the preferred production shape because the host launches the packaged CLI entrypoint directly.

### Built repo checkout without global install

If you want a production-style config without linking the package globally, build the repo first and register the compiled server with Node.

```json
{
   "servers": {
      "ui-mcp": {
         "type": "stdio",
         "command": "/absolute/path/to/node",
         "args": ["/absolute/path/to/ui-mcp/build/server.js"],
         "cwd": "/absolute/path/to/ui-mcp"
      }
   }
}
```

Before using this shape, run:

```bash
npm install
npm run build
```

That ensures both `build/server.js` and `dist/mcp-app.html` exist.

### Production guidance

- Prefer the packaged `ui-mcp` command for production registrations.
- Do not use `npm run serve:mcp:dev` or `tsx` outside development.
- Keep `cwd` pointed at the repo root when launching `build/server.js` directly.
- If the host cannot find `node` or `npm`, use absolute paths from `command -v node` or `command -v npm`.

## Mermaid Example

Use `show_mermaid_diagram` when a diagram is the clearest response shape.

Example input:

```json
{
   "title": "Checkout Flow",
   "description": "A quick visual of the current payment path.",
   "themeName": "github-dark",
   "mermaid": "flowchart TD\n  Cart[Cart] --> Address[Address]\n  Address --> Payment{Payment ready?}\n  Payment -->|Yes| Confirm[Confirm order]\n  Payment -->|No| Retry[Fix payment details]"
}
```

The server renders SVG with `beautiful-mermaid` and also includes an ASCII fallback in the structured payload for hosts that want a text version.

## Run as a command

This repo now exposes a bin command named `ui-mcp`.

For local use from this repo:

```bash
npm run build
npm link
ui-mcp
```

For a host that wants a stdio MCP command instead of `node build/server.js`, point it at `ui-mcp` after linking or installing the package.

Generic shape:

```json
{
   "servers": {
      "ui-mcp": {
         "type": "stdio",
         "command": "ui-mcp"
      }
   }
}
```

If you do not want to link it globally yet, you can still register the built server directly with Node, as shown in `.vscode/mcp.json`.

    Example shape:

    ```json
    {
       "title": "Quick Review",
       "description": "Collect a short inline review.",
       "submitLabel": "Send review",
       "appearance": {
          "theme": "dark",
          "density": "compact",
          "chrome": "minimal"
       },
       "fields": [
          {
             "id": "rating",
             "type": "range",
             "label": "Rating",
             "min": 1,
             "max": 5,
             "step": 1,
             "value": 4,
             "required": true
          },
          {
             "id": "notes",
             "type": "textarea",
             "label": "Notes",
              "placeholder": "Add feedback..."
          }
       ]
    }
    ```

       Conditional example:

       ```json
       {
          "title": "Clarify intent",
          "description": "Use Other when none of the listed options fit.",
          "fields": [
             {
                "id": "goal",
                "type": "radio",
                "label": "Main goal",
                "required": true,
                "options": [
                   { "id": "polish", "label": "Polish UI" },
                   { "id": "workflow", "label": "Build workflow demo" },
                   { "id": "other", "label": "Other" }
                ]
             },
             {
                "id": "notes",
                "type": "textarea",
                "label": "Tell me more",
                "placeholder": "Add what is not covered above",
                "showWhen": [
                   { "fieldId": "goal", "equals": "other" }
                ]
             }
          ]
       }
       ```

    For example:

   ```text
    Use the show_selection_widget tool and pass a widget schema for a quick review form.
   ```

## Acceptance criteria

1. Copilot Chat renders the inline widget.
2. The schema determines what controls are rendered.
3. Clicking submit calls the second MCP tool.
4. Submitting the widget completes the current UI turn and hands the next-turn context back to the host.

## Notes

- This project uses local stdio transport for a small, host-friendly setup.
- The renderer is generic; the conversation is supposed to provide widget schema at runtime.
- The renderer can now switch between schema-driven form payloads and Mermaid diagram payloads.
- Appearance can also be passed at runtime. If omitted, the widget defaults to dark, compact, and minimal.
- Mermaid rendering uses `beautiful-mermaid` on the server side, then sends the rendered SVG to the inline app.
- The interaction model is intentionally turn-based: render widget, stop, submit starts the next turn.
- The widget now prefers `ui/update-model-context` so capable hosts can accept the submission without routing it through chat input.
- When a host does not support model-context updates, the widget falls back to `ui/message`, and whether that is posted immediately or staged in chat input remains host-specific.
- A neutral fallback remains only so stale no-argument tool sessions fail gracefully.
- The widget UI is now bundled with Tailwind and DaisyUI, so the iframe stays self-contained and does not depend on CDN assets.
- The code is split by boundary: domain contracts/state, application message building, MCP infrastructure, and presentation rendering so behavior can be tested without coupling everything to the DOM bootstrap or the transport layer.

## Troubleshooting

- If VS Code shows `spawn node ENOENT`, the MCP extension host cannot find your Node binary.
- This workspace uses `npm run serve:mcp:dev` in [.vscode/mcp.json](.vscode/mcp.json) so VS Code restarts the TypeScript source directly during local development.
- If the MCP extension host cannot find `npm`, install Node so `npm` is on your PATH or change the `command` field in [.vscode/mcp.json](.vscode/mcp.json) to the absolute output of `command -v npm`.